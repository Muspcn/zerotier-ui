/**
 * zerotier-ui 本地管理后端（开发用）。
 *
 * 仅提供「管理员账号 / 登录会话 / 密码 / 成员备注名」接口，
 * 生产形态请使用 server/production.mjs（同时托管静态站点与 ZeroTier API 代理）。
 * 两者共用 server/lib.mjs 的存储与密码实现。
 */
import http from 'node:http'
import { getPaths, ensureSeed, createAdminApi, send } from './lib.mjs'

const PORT = Number(process.env.UI_API_PORT || 3444)
const paths = getPaths()
const admin = createAdminApi(paths)

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`)
    // 开发后端不区分前缀：Vite 已把 /ui-api 重写掉
    await admin.handle(req, res, url.pathname)
  } catch (err) {
    if (!res.headersSent) send(res, 500, { error: err.message || '服务器错误' })
  }
})

await ensureSeed(paths)
server.listen(PORT, '127.0.0.1', () => {
  console.log(`zerotier-ui admin api listening on http://127.0.0.1:${PORT}`)
  console.log(`data dir: ${paths.dataDir}`)
})
