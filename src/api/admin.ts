import axios, { type AxiosRequestConfig } from 'axios'
import { ElMessage } from 'element-plus'
import type {
  AdminMutationResult,
  AdminUserList,
  DownloadableFile,
  MemberNameMap,
  SessionResponse
} from '@/types'

/**
 * 管理后台接口封装（对应 ztncui 的登录、用户管理与密码功能）。
 *
 * ZeroTier 本地 API 不提供账号体系，因此这部分由项目自带的轻量后端
 * （server/index.mjs）提供，请求走 /ui-api 代理，携带 cookie 会话。
 */
const client = axios.create({
  baseURL: '/ui-api',
  timeout: 10000,
  withCredentials: true
})

client.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const message = error.response?.data?.error || error.message || '请求失败'
    ElMessage.error(message)
    return Promise.reject(error)
  }
)

interface AdminClient {
  get<T = unknown>(url: string, config?: AxiosRequestConfig): Promise<T>
  post<T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T>
  put<T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T>
  delete<T = unknown>(url: string, config?: AxiosRequestConfig): Promise<T>
}

/** 响应拦截器已解包 response.data，这里显式声明返回值类型。 */
const http = client as unknown as AdminClient

/** 获取当前登录会话；未登录时 user 为 null。 */
export const getSession = () => http.get<SessionResponse>('/session')

/** 登录，成功后后端通过 Set-Cookie 建立会话。 */
export const login = (username: string, password: string) =>
  http.post<SessionResponse>('/login', { username, password })

/** 退出登录并清除会话。 */
export const logout = () => http.post<AdminMutationResult>('/logout')

/** 获取管理员用户列表。 */
export const listUsers = () => http.get<AdminUserList>('/users')

/** 新建管理员用户并设置初始密码。 */
export const createUser = (payload: {
  username: string
  password: string
  password2: string
  pass_set?: boolean
}) => http.post<AdminMutationResult>('/users', payload)

/** 修改指定用户的密码；pass_set 表示下次登录是否强制再次修改。 */
export const updateUserPassword = (
  username: string,
  payload: { password: string; password2: string; pass_set?: boolean }
) => http.put<AdminMutationResult>(`/users/${encodeURIComponent(username)}/password`, payload)

/** 删除管理员用户；不允许删除当前登录用户。 */
export const deleteUser = (username: string) =>
  http.delete<AdminMutationResult>(`/users/${encodeURIComponent(username)}`)

/** 获取成员备注名映射（对应 ztncui 的 node-persist 存储）。 */
export const listMemberNames = () => http.get<MemberNameMap>('/member-names')

/** 设置成员备注名。 */
export const setMemberName = (id: string, name: string) =>
  http.put<AdminMutationResult>(`/member-names/${encodeURIComponent(id)}`, { name })

/** 删除成员备注名。 */
export const deleteMemberName = (id: string) =>
  http.delete<AdminMutationResult>(`/member-names/${encodeURIComponent(id)}`)

/** 列出可下载的 planet / moon 文件。 */
export const listFiles = () => http.get<DownloadableFile[]>('/files')

/**
 * 文件下载链接。浏览器直接访问该同源地址即可下载，
 * 会话 cookie 会自动随请求发送，后端据此鉴权。
 */
export const fileDownloadUrl = (name: string) =>
  `/ui-api/files/${encodeURIComponent(name)}`
