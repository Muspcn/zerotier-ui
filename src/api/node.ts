import request from './request'
import type {
  MoonPayload,
  SettingsPayload,
  ZtBond,
  ZtConfig,
  ZtHealth,
  ZtLocalNetwork,
  ZtMoon,
  ZtPeer,
  ZtStatus
} from '@/types'

/**
 * 节点服务接口封装。
 *
 * 对应 ZeroTier One 本地 HTTP 控制面（OneService），
 * 包括本机状态、健康检查、配置、Moon、网络加入/退出、Peer、Bond、SSO 等。
 */

/** 获取节点运行状态：地址、版本、在线状态、监听地址、Planet 信息等。 */
export const getStatus = () => request.get<ZtStatus>('/status')

/** 健康检查；该端点无需鉴权，适合做前端探活。 */
export const getHealth = () => request.get<ZtHealth>('/health')

/** 获取 Prometheus 格式指标文本（需要 metrics token 或普通 auth token）。 */
export const getMetrics = () => request.get<string>('/metrics', { responseType: 'text' })

/** 读取 local.conf 配置内容；未创建 local.conf 时返回空对象。 */
export const getConfig = () => request.get<ZtConfig>('/config')

/** 写回 local.conf 的 settings 段，例如 allowManagementFrom、primaryPort。 */
export const updateSettings = (settings: SettingsPayload) =>
  request.post<ZtConfig>('/config/settings', settings)

/** 写回 local.conf settings（PUT 版本）。 */
export const updateSettingsPut = (settings: SettingsPayload) =>
  request.put<ZtConfig>('/config/settings', settings)

/** 获取已部署的 Moon 列表。 */
export const listMoons = () => request.get<ZtMoon[]>('/moon')

/** 获取单个 Moon 详情。 */
export const getMoon = (id: string) => request.get<ZtMoon>(`/moon/${id}`)

/** 部署或更新 Moon：body 中可传 seed 等参数。 */
export const addMoon = (id: string, payload: MoonPayload = {}) =>
  request.post<ZtMoon>(`/moon/${id}`, payload)

/** 部署或更新 Moon（PUT 版本）。 */
export const updateMoon = (id: string, payload: MoonPayload = {}) =>
  request.put<ZtMoon>(`/moon/${id}`, payload)

/** 移除 Moon。 */
export const deleteMoon = (id: string) => request.delete<ZtMoon>(`/moon/${id}`)

/** 获取本节点已加入的网络列表。 */
export const listLocalNetworks = () => request.get<ZtLocalNetwork[]>('/network')

/** 获取本节点某个网络的 membership 详情。 */
export const getLocalNetwork = (nwid: string) => request.get<ZtLocalNetwork>(`/network/${nwid}`)

/** 加入网络；POST 到 /network/{nwid} 即可，body 可省略。 */
export const joinNetwork = (nwid: string) => request.post<ZtLocalNetwork>(`/network/${nwid}`)

/** 加入网络（PUT 版本）。 */
export const joinNetworkPut = (nwid: string) => request.put<ZtLocalNetwork>(`/network/${nwid}`)

/** 离开网络。 */
export const leaveNetwork = (nwid: string) => request.delete<ZtLocalNetwork>(`/network/${nwid}`)

/** 获取所有 Peer 连接。 */
export const listPeers = () => request.get<ZtPeer[]>('/peer')

/** 获取单个 Peer 详情：角色、延迟、物理路径等。 */
export const getPeer = (id: string) => request.get<ZtPeer>(`/peer/${id}`)

/** 获取指定 Peer 的 Bond 聚合链路状态。 */
export const getBond = (id: string) => request.get<ZtBond>(`/bond/show/${id}`)

/** 强制切换 Bond 链路，用于链路故障排查。 */
export const rotateBond = (id: string) => request.post<Record<string, unknown>>(`/bond/rotate/${id}`)

/** 强制切换 Bond 链路（PUT 版本）。 */
export const rotateBondPut = (id: string) => request.put<Record<string, unknown>>(`/bond/rotate/${id}`)

/** 设置 Bond 链路的 MTU；address 为 IP 或 CIDR。 */
export const setBondMtu = (mtu: number, name: string, address: string) =>
  request.post<Record<string, unknown>>(`/bond/setmtu/${mtu}/${name}/${address}`)

/** 设置 Bond 链路 MTU（PUT 版本）。 */
export const setBondMtuPut = (mtu: number, name: string, address: string) =>
  request.put<Record<string, unknown>>(`/bond/setmtu/${mtu}/${name}/${address}`)

/** 获取 SSO 登录页 HTML；需要 ZeroTier 编译时启用 SSO 支持，否则可能返回 500。 */
export const getSsoPage = () => request.get<string>('/sso', { responseType: 'text' })

/**
 * 获取 ZeroTier 自带的静态 Web UI 页面。
 * 本项目不依赖它，仅作为接口完整性保留。
 */
export const getStaticAppPage = (path = '') =>
  request.get<string>(`/app${path}`, { responseType: 'text' })
