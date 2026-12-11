/**
 * zerotier-ui 生产服务器（ztncui 的 drop-in 替代品）。
 *
 * 单进程提供 ztncui 所需的全部能力：
 *   1. 静态托管 Vite 构建产物 dist/，并对 Vue Router(history) 做 SPA fallback
 *   2. /ui-api/*  管理接口（登录 / 用户 / 密码 / 成员备注），复用 server/lib.mjs
 *   3. /zt-api/*  反向代理到 ZeroTier 本地 API，自动注入 X-ZT1-Auth
 *
 * 环境变量契约与 ztncui 的 bin/www + token.js 完全对齐：
 *   HTTP_PORT             HTTP 端口，默认 3000
 *   HTTP_ALL_INTERFACES   有值则监听所有网卡，否则只监听 localhost
 *   HTTPS_PORT            HTTPS 端口，有值才启用
 *   HTTPS_HOST            HTTPS 监听地址
 *   ZT_ADDR               ZeroTier API 地址，默认 localhost:9993
 *   ZT_TOKEN              API token；未设置则读取 /var/lib/zerotier-one/authtoken.secret
 *   ZTUI_DATA_DIR         管理数据目录，默认 <cwd>/etc
 *   ZTUI_STATIC_DIR       静态站点目录，默认 <cwd>/dist
 *   TLS_CERT / TLS_KEY    TLS 证书路径，默认 etc/tls/fullchain.pem 与 privkey.pem
 */
import http from 'node:http'
import https from 'node:https'
import fs from 'node:fs/promises'
import fsSync from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { getPaths, ensureSeed, createAdminApi, send } from './lib.mjs'
import { loadDotEnv } from './dotenv.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')

// 与 ztncui 一致：从工作目录的 .env 读取配置（进程环境变量优先）
loadDotEnv(path.join(process.cwd(), '.env'))

const HTTP_PORT = normalizePort(process.env.HTTP_PORT || '3000')
const HTTP_ALL_INTERFACES = !!process.env.HTTP_ALL_INTERFACES
const HTTPS_PORT = normalizePort(process.env.HTTPS_PORT || '')
const HTTPS_HOST = process.env.HTTPS_HOST || null
const ZT_ADDR = normalizeAddr(process.env.ZT_ADDR || 'localhost:9993')
const ZT_TOKEN = process.env.ZT_TOKEN || ''
const STATIC_DIR = path.resolve(process.env.ZTUI_STATIC_DIR || path.join(ROOT, 'dist'))
const paths = getPaths()

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.eot': 'application/vnd.ms-fontobject',
  '.map': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8'
}

function normalizePort(val) {
  if (val === '' || val === null || val === undefined) return false
  const port = parseInt(String(val), 10)
  if (Number.isNaN(port)) return String(val) // 命名管道
  return port >= 0 ? port : false
}

function normalizeAddr(addr) {
  const value = String(addr).trim().replace(/\/$/, '')
  return /^https?:\/\//i.test(value) ? value : `http://${value}`
}

let cachedToken = ZT_TOKEN
async function getToken() {
  if (cachedToken) return cachedToken.trim()
  try {
    cachedToken = await fs.readFile('/var/lib/zerotier-one/authtoken.secret', 'utf8')
    return cachedToken.trim()
  } catch (err) {
    throw new Error('无法读取 ZeroTier token，请设置 ZT_TOKEN 或确保 authtoken.secret 可读')
  }
}

/* --------------------------- 静态文件服务 --------------------------- */

async function serveStatic(pathname, res) {
  // 解码并阻止路径穿越
  let decoded
  try {
    decoded = decodeURIComponent(pathname)
  } catch {
    return sendText(res, 400, 'Bad request')
  }
  const relative = decoded.replace(/^\/+/, '')
  const target = path.resolve(STATIC_DIR, relative)
  if (target !== STATIC_DIR && !target.startsWith(STATIC_DIR + path.sep)) {
    return sendText(res, 403, 'Forbidden')
  }

  try {
    const stat = await fs.stat(target)
    if (stat.isFile()) return sendFile(res, target)
  } catch {
    // 落到 SPA fallback
  }

  // SPA fallback：history 路由下所有未知路径返回 index.html
  const indexFile = path.join(STATIC_DIR, 'index.html')
  try {
    await fs.access(indexFile)
    return sendFile(res, indexFile)
  } catch {
    return sendText(res, 404, 'dist/index.html not found, run `npm run build` first')
  }
}

async function sendFile(res, file) {
  try {
    const body = await fs.readFile(file)
    const ext = path.extname(file).toLowerCase()
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': file.includes(`${path.sep}assets${path.sep}`) ? 'public, max-age=31536000, immutable' : 'no-cache'
    })
    res.end(body)
  } catch {
    sendText(res, 404, 'Not found')
  }
}

function sendText(res, status, text) {
  res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' })
  res.end(text)
}

/* --------------------------- ZeroTier API 代理 --------------------------- */

async function proxyToZeroTier(req, res, url) {
  const target = new URL(ZT_ADDR + url.pathname + url.search)
  let body = null
  if (!['GET', 'HEAD'].includes(req.method)) {
    const chunks = []
    for await (const chunk of req) chunks.push(chunk)
    body = Buffer.concat(chunks)
  }

  const headers = {}
  // 透传必要的请求头，避免把 cookie 泄露给 ZeroTier
  for (const key of ['content-type', 'accept']) {
    if (req.headers[key]) headers[key] = req.headers[key]
  }
  try {
    headers['X-ZT1-Auth'] = await getToken()
  } catch (err) {
    return send(res, 502, { error: err.message })
  }

  try {
    const upstream = await fetch(target, {
      method: req.method,
      headers,
      body,
      signal: AbortSignal.timeout(20000)
    })
    const contentType = upstream.headers.get('content-type') || 'application/json; charset=utf-8'
    const buffer = Buffer.from(await upstream.arrayBuffer())
    res.writeHead(upstream.status, { 'Content-Type': contentType })
    res.end(buffer)
  } catch (err) {
    if (!res.headersSent) {
      send(res, 502, { error: `ZeroTier API 不可达: ${err.message}`, upstream: ZT_ADDR })
    }
  }
}

/* ------------------------------ 主请求入口 ------------------------------ */

const admin = createAdminApi(paths)

const handler = async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`)
    const pathname = url.pathname

    if (pathname.startsWith('/ui-api/')) {
      const inner = pathname.slice('/ui-api'.length)
      await admin.handle(req, res, inner)
      return
    }
    if (pathname === '/ui-api') {
      send(res, 404, { error: '接口不存在' })
      return
    }

    if (pathname.startsWith('/zt-api/')) {
      await proxyToZeroTier(req, res, {
        pathname: pathname.slice('/zt-api'.length),
        search: url.search
      })
      return
    }
    if (pathname === '/zt-api') {
      send(res, 404, { error: '接口不存在' })
      return
    }

    // ACME challenge 保留（对齐 ztncui 的 public/.well-known）
    if (pathname.startsWith('/.well-known/')) {
      return serveStatic(pathname, res)
    }

    return serveStatic(pathname, res)
  } catch (err) {
    if (!res.headersSent) send(res, 500, { error: err.message || '服务器错误' })
  }
}

/* ------------------------------ 启动 ------------------------------ */

await ensureSeed(paths)

const httpServer = http.createServer(handler)
if (HTTP_PORT !== false) {
  const bind = HTTP_ALL_INTERFACES ? undefined : 'localhost'
  httpServer.listen(HTTP_PORT, bind, () => {
    console.log(`zerotier-ui HTTP listening on http://${bind || '0.0.0.0'}:${HTTP_PORT}`)
  })
}

let httpsServer = null
if (HTTPS_PORT !== false) {
  const certFile = process.env.TLS_CERT || path.join(paths.dataDir, 'tls', 'fullchain.pem')
  const keyFile = process.env.TLS_KEY || path.join(paths.dataDir, 'tls', 'privkey.pem')
  try {
    httpsServer = https.createServer({
      cert: fsSync.readFileSync(certFile),
      key: fsSync.readFileSync(keyFile)
    }, handler)
    httpsServer.listen(HTTPS_PORT, HTTPS_HOST, () => {
      console.log(`zerotier-ui HTTPS listening on https://${HTTPS_HOST || '0.0.0.0'}:${HTTPS_PORT}`)
    })
  } catch (err) {
    console.error(`HTTPS 启动失败（${err.message}），请检查 ${certFile} 与 ${keyFile}`)
  }
}

console.log(`static: ${STATIC_DIR}`)
console.log(`data:   ${paths.dataDir}`)
console.log(`zt:     ${ZT_ADDR}`)
