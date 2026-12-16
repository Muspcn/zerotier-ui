/** 当前登录用户（对应 ztncui 的 req.session.user）。 */
export interface AdminUser {
  /** 用户名 */
  name: string
  /** 是否需要在下次登录时强制修改密码 */
  pass_set: boolean
}

/** GET /session 的返回内容。 */
export interface SessionResponse {
  user: AdminUser | null
}

/** GET /users 的返回内容。 */
export type AdminUserList = AdminUser[]

/** 登录 / 创建用户 / 修改密码的通用返回。 */
export interface AdminMutationResult {
  name?: string
  pass_set?: boolean
  ok?: boolean
  error?: string
}

/** 成员备注名映射（替代 ztncui 的 node-persist）。 */
export type MemberNameMap = Record<string, string>

/** 可下载文件类型。 */
export type PlanetFileKind = 'planet' | 'moon'

/** dist 目录中的可下载文件（GET /files）。 */
export interface DownloadableFile {
  name: string
  kind: PlanetFileKind
  size: number
  mtime: number
}
