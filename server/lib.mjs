/**
 * zerotier-ui 管理后端共享模块。
 *
 * 被 server/index.mjs（开发）与 server/production.mjs（生产）共同复用，
 * 保证「账号 / 会话 / 密码 / 成员备注」在两种运行形态下行为一致。
 *
 * 与 ztncui 的兼容契约：
 *  - 密码文件默认位于 <工作目录>/etc/passwd，格式为 ztncui 同款 JSON：
 *    { "admin": { "name": "admin", "pass_set": false, "hash": "$argon2i$..." } }
 *  - 既支持读取 ztncui 的 argon2 哈希（hash-wasm 纯 WASM 验证，无需本地编译），
 *    也支持读取/写入 scrypt 哈希（新格式，避免 native 依赖）。
 *  - 密码最小长度 10 位，pass_set=false 表示下次登录强制改密。
 */
import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import hashWasm from 'hash-wasm'

const { argon2Verify } = hashWasm

export const MIN_PASSWORD_LENGTH = 10
export const COOKIE = 'ztui_session'

function resolveDataDir() {
  if (process.env.ZTUI_DATA_DIR) return path.resolve(process.env.ZTUI_DATA_DIR)
  // 与 ztncui 一致：相对当前工作目录的 etc/
  return path.resolve(process.cwd(), 'etc')
}

export function getPaths() {
  const dataDir = resolveDataDir()
  return {
    dataDir,
    passwdFile: path.join(dataDir, 'passwd'),
    defaultPasswdFile: path.join(dataDir, 'default.passwd'),
    namesFile: path.join(dataDir, 'member-names.json'),
    distDir: resolveDistDir()
  }
}

/**
 * 解析 planet / moon 文件目录（docker-zerotier-planet 的 dist 卷）。
 * - 生产容器：UI 在 /app/zerotier-ui，文件在 /app/dist，即 cwd 的 ../dist
 * - 可通过 ZTUI_PLANET_DIR 显式覆盖（裸机部署或自定义路径）
 */
function resolveDistDir() {
  if (process.env.ZTUI_PLANET_DIR) return path.resolve(process.env.ZTUI_PLANET_DIR)
  return path.resolve(process.cwd(), '..', 'dist')
}

/* ------------------------------ 密码哈希 ------------------------------ */

/** 生成新密码哈希（scrypt，无 native 依赖）。 */
export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex')
  const hash = crypto.scryptSync(password, salt, 64).toString('hex')
  return `scrypt$${salt}$${hash}`
}

/**
 * 校验密码，兼容两种格式：
 *  - $argon2i$ / $argon2d$ / $argon2id$：ztncui 原生格式，用 hash-wasm 验证
 *  - scrypt$：本项目的格式
 */
export async function verifyPassword(password, stored) {
  if (!stored) return false
  const value = String(stored)
  try {
    if (value.startsWith('scrypt$')) {
      const [, salt, hash] = value.split('$')
      if (!salt || !hash) return false
      const actual = crypto.scryptSync(password, salt, 64).toString('hex')
      const a = Buffer.from(actual, 'hex')
      const b = Buffer.from(hash, 'hex')
      return a.length === b.length && crypto.timingSafeEqual(a, b)
    }
    if (value.startsWith('$argon2')) {
      return await argon2Verify({ password, hash: value })
    }
    return false
  } catch {
    return false
  }
}

/* ------------------------------ 存储读写 ------------------------------ */

export async function readJson(file, fallback) {
  try {
    return JSON.parse(await fs.readFile(file, 'utf8'))
  } catch {
    return fallback
  }
}

async function writeJson(file, value) {
  await fs.mkdir(path.dirname(file), { recursive: true })
  await fs.writeFile(file, JSON.stringify(value, null, 2), 'utf8')
  await fs.chmod(file, 0o600)
}

/**
 * 首次启动时播种账号，行为对齐 ztncui 的 after-install.sh：
 *   1. 若 etc/passwd 已存在（例如从旧 ztncui 拷贝而来），原样保留 —— argon2 哈希可直接登录
 *   2. 否则若 etc/default.passwd 存在，复制它（与 ztncui 默认账号一致）
 *   3. 再否则生成一个 scrypt 格式的 admin/password
 */
export async function ensureSeed(paths) {
  const users = await readJson(paths.passwdFile, null)
  if (!users || typeof users !== 'object') {
    const defaults = await readJson(paths.defaultPasswdFile, null)
    if (defaults && typeof defaults === 'object') {
      await writeJson(paths.passwdFile, defaults)
    } else {
      await writeJson(paths.passwdFile, {
        admin: { name: 'admin', pass_set: false, hash: hashPassword('password') }
      })
    }
  }
  if (!(await readJson(paths.namesFile, null))) {
    await writeJson(paths.namesFile, {})
  }
}

/* ------------------------------ HTTP 工具 ------------------------------ */

export function send(res, status, body, headers = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', ...headers })
  res.end(JSON.stringify(body))
}

/** planet 或 moon 文件：planet 以及 <16位十六进制>.moon。 */
function ALLOWED_FILE(name) {
  return name === 'planet' || /^[0-9a-fA-F]{16}\.moon$/.test(name)
}

/**
 * 列出 dist 目录中的可下载文件，返回 [{ name, kind, size, mtime }]。
 * kind 为 'planet' 或 'moon'；目录不存在或读取失败时返回空数组。
 */
export async function listPlanetFiles(distDir) {
  let entries
  try {
    entries = await fs.readdir(distDir, { withFileTypes: true })
  } catch {
    return []
  }
  const files = []
  for (const entry of entries) {
    if (!entry.isFile() || !ALLOWED_FILE(entry.name)) continue
    try {
      const stat = await fs.stat(path.join(distDir, entry.name))
      files.push({
        name: entry.name,
        kind: entry.name === 'planet' ? 'planet' : 'moon',
        size: stat.size,
        mtime: stat.mtimeMs
      })
    } catch {
      // 文件可能在读取瞬间被移除，跳过
    }
  }
  // planet 排在前面，moon 按名称排序
  files.sort((a, b) => {
    if (a.kind !== b.kind) return a.kind === 'planet' ? -1 : 1
    return a.name.localeCompare(b.name)
  })
  return files
}

export function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = ''
    req.on('data', (chunk) => {
      raw += chunk
      if (raw.length > 1e6) reject(new Error('body too large'))
    })
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {})
      } catch (err) {
        reject(err)
      }
    })
  })
}

export function validatePassword(password, password2) {
  if (!password || password.length < MIN_PASSWORD_LENGTH) {
    return `密码长度至少 ${MIN_PASSWORD_LENGTH} 位`
  }
  if (password2 !== undefined && password !== password2) return '两次输入的密码不一致'
  return null
}

/* ------------------------------ 管理接口 ------------------------------ */

/**
 * 创建管理接口处理器。
 * 返回一个 async handle(req, res, pathname) => boolean，
 * true 表示该请求已被处理，false 表示不属于管理接口。
 */
export function createAdminApi(paths) {
  const sessions = new Map()

  function tokenFrom(req) {
    const cookie = req.headers.cookie || ''
    return cookie
      .split(';')
      .map((item) => item.trim())
      .find((item) => item.startsWith(`${COOKIE}=`))
      ?.slice(COOKIE.length + 1)
  }

  function getSession(req) {
    const token = tokenFrom(req)
    return token ? sessions.get(token) : null
  }

  async function handle(req, res, pathname) {
    const method = req.method

    // ---- 无需登录 ----
    if (pathname === '/session' && method === 'GET') {
      send(res, 200, { user: getSession(req) || null })
      return true
    }

    if (pathname === '/login' && method === 'POST') {
      const { username, password } = await readBody(req)
      const users = await readJson(paths.passwdFile, {})
      const user = users[username]
      if (!user || !(await verifyPassword(password, user.hash))) {
        send(res, 401, { error: '用户名或密码错误' })
        return true
      }
      const token = crypto.randomBytes(32).toString('hex')
      const sessionUser = { name: user.name, pass_set: !!user.pass_set }
      sessions.set(token, sessionUser)
      send(res, 200, { user: sessionUser }, {
        'Set-Cookie': `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax`
      })
      return true
    }

    if (pathname === '/logout' && method === 'POST') {
      const token = tokenFrom(req)
      if (token) sessions.delete(token)
      send(res, 200, { ok: true }, {
        'Set-Cookie': `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax`
      })
      return true
    }

    // ---- 以下需要登录 ----
    if (!getSession(req)) {
      send(res, 401, { error: '未登录或会话已过期' })
      return true
    }

    // ---- planet / moon 文件下载（需登录） ----
    if (pathname === '/files' && method === 'GET') {
      send(res, 200, await listPlanetFiles(paths.distDir))
      return true
    }

    const fileMatch = pathname.match(/^\/files\/([^/]+)$/)
    if (fileMatch && method === 'GET') {
      let name
      try {
        name = decodeURIComponent(fileMatch[1])
      } catch {
        send(res, 400, { error: '文件名无效' })
        return true
      }
      // 白名单校验：仅允许 planet、*.moon、*.moon 的备份等安全文件名，杜绝路径穿越
      if (!/^[A-Za-z0-9._-]+$/.test(name) || name.includes('..') || !ALLOWED_FILE(name)) {
        send(res, 400, { error: '不允许下载该文件' })
        return true
      }
      const target = path.join(paths.distDir, name)
      try {
        const stat = await fs.stat(target)
        if (!stat.isFile()) throw new Error('not a file')
        const body = await fs.readFile(target)
        res.writeHead(200, {
          'Content-Type': 'application/octet-stream',
          'Content-Disposition': `attachment; filename="${name}"`,
          'Content-Length': body.length,
          'Cache-Control': 'no-store'
        })
        res.end(body)
      } catch {
        send(res, 404, { error: '文件不存在' })
      }
      return true
    }

    if (pathname === '/users' && method === 'GET') {
      const users = await readJson(paths.passwdFile, {})
      send(res, 200, Object.values(users).map((u) => ({ name: u.name, pass_set: !!u.pass_set })))
      return true
    }

    if (pathname === '/users' && method === 'POST') {
      const { username, password, password2, pass_set } = await readBody(req)
      if (!username || !/^[a-zA-Z0-9_-]{1,32}$/.test(username)) {
        send(res, 400, { error: '用户名只能包含字母、数字、下划线和连字符，且不超过 32 位' })
        return true
      }
      const error = validatePassword(password, password2)
      if (error) { send(res, 400, { error }); return true }
      const users = await readJson(paths.passwdFile, {})
      if (users[username]) { send(res, 409, { error: '用户已存在' }); return true }
      users[username] = { name: username, pass_set: pass_set === true, hash: hashPassword(password) }
      await writeJson(paths.passwdFile, users)
      send(res, 201, { name: username, pass_set: !!users[username].pass_set })
      return true
    }

    const passwordMatch = pathname.match(/^\/users\/([^/]+)\/password$/)
    if (passwordMatch && method === 'PUT') {
      const name = decodeURIComponent(passwordMatch[1])
      const { password, password2, pass_set } = await readBody(req)
      const error = validatePassword(password, password2)
      if (error) { send(res, 400, { error }); return true }
      const users = await readJson(paths.passwdFile, {})
      if (!users[name]) { send(res, 404, { error: '用户不存在' }); return true }
      users[name].hash = hashPassword(password)
      users[name].pass_set = pass_set === true
      await writeJson(paths.passwdFile, users)
      for (const session of sessions.values()) {
        if (session.name === name) session.pass_set = users[name].pass_set
      }
      send(res, 200, { name, pass_set: users[name].pass_set })
      return true
    }

    const userMatch = pathname.match(/^\/users\/([^/]+)$/)
    if (userMatch && method === 'DELETE') {
      const name = decodeURIComponent(userMatch[1])
      const users = await readJson(paths.passwdFile, {})
      if (!users[name]) { send(res, 404, { error: '用户不存在' }); return true }
      if (getSession(req)?.name === name) {
        send(res, 400, { error: '不能删除当前登录的用户' })
        return true
      }
      delete users[name]
      await writeJson(paths.passwdFile, users)
      for (const [token, session] of sessions) {
        if (session.name === name) sessions.delete(token)
      }
      send(res, 200, { ok: true })
      return true
    }

    if (pathname === '/member-names' && method === 'GET') {
      send(res, 200, await readJson(paths.namesFile, {}))
      return true
    }

    const nameMatch = pathname.match(/^\/member-names\/([^/]+)$/)
    if (nameMatch && method === 'PUT') {
      const { name } = await readBody(req)
      const names = await readJson(paths.namesFile, {})
      names[decodeURIComponent(nameMatch[1])] = String(name || '')
      await writeJson(paths.namesFile, names)
      send(res, 200, { ok: true })
      return true
    }
    if (nameMatch && method === 'DELETE') {
      const names = await readJson(paths.namesFile, {})
      delete names[decodeURIComponent(nameMatch[1])]
      await writeJson(paths.namesFile, names)
      send(res, 200, { ok: true })
      return true
    }

    // 属于 /ui-api 前缀但未匹配：明确 404，避免落到 SPA
    send(res, 404, { error: '接口不存在' })
    return true
  }

  return { handle, sessions }
}
