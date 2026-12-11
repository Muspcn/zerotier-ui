import request from './request'
import type {
  ControllerInfo,
  MemberMap,
  MemberPayload,
  NetworkPayload,
  UnstableList,
  ZtMember,
  ZtNetwork
} from '@/types'

/**
 * 控制器接口封装。
 *
 * 对应 ZeroTier 嵌入式网络控制器（EmbeddedNetworkController）。
 * 管理网络与成员，数据存于容器的 controller.d 目录。
 */

/** 获取控制器运行状态：是否启用、API 版本、数据库是否就绪。 */
export const getControllerInfo = () => request.get<ControllerInfo>('/controller')

/** 获取网络 ID 列表（仅 16 位十六进制 ID 字符串数组）。 */
export const listNetworks = () => request.get<string[]>('/controller/network')

/** 新方式创建网络：请求体直接携带 name / routes / ipAssignmentPools 等配置。 */
export const createNetwork = (payload: NetworkPayload) =>
  request.post<ZtNetwork>('/controller/network', payload)

/** 新方式创建网络（PUT 等价于 POST，供兼容场景使用）。 */
export const createNetworkPut = (payload: NetworkPayload) =>
  request.put<ZtNetwork>('/controller/network', payload)

/**
 * 旧方式创建网络：路径中使用本节点地址加六个下划线。
 * ztncui 使用此方式；新代码优先使用 createNetwork。
 */
export const createNetworkLegacy = (nodeAddress: string, payload: NetworkPayload = {}) =>
  request.post<ZtNetwork>(`/controller/network/${nodeAddress}______`, payload)

/** 旧方式创建网络的 PUT 版本。 */
export const createNetworkLegacyPut = (nodeAddress: string, payload: NetworkPayload = {}) =>
  request.put<ZtNetwork>(`/controller/network/${nodeAddress}______`, payload)

/** 获取单个网络的完整配置。 */
export const getNetwork = (nwid: string) => request.get<ZtNetwork>(`/controller/network/${nwid}`)

/** 修改网络配置：可改名称、私网、路由、地址池、DNS、规则、tags、capabilities 等。 */
export const updateNetwork = (nwid: string, payload: NetworkPayload) =>
  request.post<ZtNetwork>(`/controller/network/${nwid}`, payload)

/** 修改网络配置（PUT 版本）。 */
export const updateNetworkPut = (nwid: string, payload: NetworkPayload) =>
  request.put<ZtNetwork>(`/controller/network/${nwid}`, payload)

/** 删除网络，不可恢复，操作前请确认已备份 controller.d。 */
export const deleteNetwork = (nwid: string) => request.delete<ZtNetwork>(`/controller/network/${nwid}`)

/** 获取成员 ID 到配置修订号（revision）的简化映射。 */
export const listMembers = (nwid: string) =>
  request.get<MemberMap>(`/controller/network/${nwid}/member`)

/** 增强版成员列表：data 为完整成员对象，meta 含 totalCount / authorizedCount。 */
export const getUnstableMembers = (nwid: string) =>
  request.get<UnstableList<ZtMember>>(`/unstable/controller/network/${nwid}/member`)

/** 增强版网络列表：一次返回完整网络对象及成员统计，避免 N+1 请求。 */
export const getUnstableNetworks = () =>
  request.get<UnstableList<ZtNetwork>>('/unstable/controller/network')

/** 获取单个成员详情。 */
export const getMember = (nwid: string, id: string) =>
  request.get<ZtMember>(`/controller/network/${nwid}/member/${id}`)

/** 修改成员：授权状态、网桥、IP 分配、tags、capabilities、名称等。 */
export const updateMember = (nwid: string, id: string, payload: MemberPayload) =>
  request.post<ZtMember>(`/controller/network/${nwid}/member/${id}`, payload)

/** 修改成员（PUT 版本）。 */
export const updateMemberPut = (nwid: string, id: string, payload: MemberPayload) =>
  request.put<ZtMember>(`/controller/network/${nwid}/member/${id}`, payload)

/** 从网络中移除成员，成员下次连接会重新出现但需重新授权。 */
export const deleteMember = (nwid: string, id: string) =>
  request.delete<ZtMember>(`/controller/network/${nwid}/member/${id}`)
