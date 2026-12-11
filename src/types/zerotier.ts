/**
 * ZeroTier 本地 API 的完整数据模型。
 *
 * 数据来源：ZeroTierOne 1.14.1 / service/OneService.cpp 与
 * nonfree/controller/EmbeddedNetworkController.cpp，字段均按实际响应定义。
 */

/** 控制器运行状态。对应 GET /controller。 */
export interface ControllerInfo {
  /** 是否启用了嵌入式网络控制器 */
  controller: boolean
  /** 控制器 API 版本号，当前实测为 4 */
  apiVersion: number
  /** 控制器时钟（Unix 毫秒） */
  clock: number
  /** 控制器数据库是否就绪，false 时接口可能返回 503 */
  databaseReady: boolean
}

/** 网络路由条目：目标网段与下一跳网关。 */
export interface ZtRoute {
  /** CIDR 目标网段，例如 10.0.0.0/24 */
  target: string
  /** 网关 IP；同网段直连时为 null */
  via: string | null
}

/** 自动分配 IP 的地址池，包含起止 IP。 */
export interface ZtIpPool {
  /** 起始 IP */
  ipRangeStart: string
  /** 结束 IP */
  ipRangeEnd: string
}

/** IPv4 / IPv6 地址分配模式。 */
export interface ZtAssignMode {
  /** 使用 ZeroTier 自动分配 */
  zt?: boolean
  /** RFC4193 唯一本地地址（仅 IPv6） */
  rfc4193?: boolean
  /** 6plane 地址（仅 IPv6） */
  '6plane'?: boolean
}

/** 网络内 DNS 配置（对象形式，旧版本可能返回该结构）。 */
export interface ZtDns {
  domain?: string
  servers?: string[]
}

/** DNS 返回结构：1.14.1 默认返回空数组，部分场景返回对象。 */
export type ZtDnsConfig = ZtDns | Array<Record<string, unknown>>

/** SSO 相关配置，随网络对象一起返回。 */
export interface ZtSsoConfig {
  ssoClientId?: string
  ssoLinkedId?: string
  ssoAuthorizationEndpoint?: string | null
  ssoIssuer?: string
  ssoProvider?: string
  [key: string]: unknown
}

/** 网络规则条目（ZeroTier 规则引擎）。 */
export interface ZtRule {
  /** 是否对规则取反 */
  not?: boolean
  /** 规则之间是否为“或”关系 */
  or?: boolean
  /** 规则类型，例如 ACTION_ACCEPT */
  type?: string
  [key: string]: unknown
}

/** 网络能力（capability），一组规则的集合。 */
export interface ZtCapability {
  id: number
  default?: boolean
  rules?: ZtRule[]
}

/** 网络标签定义。 */
export interface ZtTag {
  id: number
  default?: number | null
}

/** 网络对象。对应 /controller/network/{nwid} 与增强版列表。 */
export interface ZtNetwork {
  /** 16 位十六进制网络 ID */
  id: string
  /** 同 id，历史兼容字段 */
  nwid: string
  /** 网络名称 */
  name?: string
  /** 是否为私有网络（需要成员授权） */
  private?: boolean
  /** 是否允许广播 */
  enableBroadcast?: boolean
  /** 组播限制数量 */
  multicastLimit?: number
  /** MTU 值 */
  mtu?: number
  /** 网络创建时间（Unix 毫秒） */
  creationTime?: number
  /** 配置修订版本号 */
  revision?: number
  /** 路由表 */
  routes?: ZtRoute[]
  /** IP 自动分配池 */
  ipAssignmentPools?: ZtIpPool[]
  /** IPv4 分配模式 */
  v4AssignMode?: ZtAssignMode
  /** IPv6 分配模式 */
  v6AssignMode?: ZtAssignMode
  /** DNS 配置；1.14.1 默认返回空数组，旧版本可能返回对象 */
  dns?: ZtDnsConfig
  /** 规则列表 */
  rules?: ZtRule[]
  /** 规则源文本，通常为空字符串 */
  rulesSource?: string
  /** 能力列表 */
  capabilities?: ZtCapability[]
  /** 标签定义 */
  tags?: ZtTag[]
  /** 中继节点地址列表 */
  relays?: string[]
  /** 网络级 auth token 映射；实测 1.14.1 返回 [null] */
  authTokens?: Record<string, number | null> | Array<number | null>
  /** SSO / 授权端点 */
  authorizationEndpoint?: string
  /** OAuth 客户端 ID */
  clientId?: string
  /** 是否启用 SSO 认证 */
  ssoEnabled?: boolean
  /** SSO 详细配置 */
  ssoConfig?: ZtSsoConfig
  /** 远程 trace 目标节点 */
  remoteTraceTarget?: string | null
  /** 远程 trace 级别 */
  remoteTraceLevel?: number
  /** 对象类型，固定为 network */
  objtype?: 'network'
  /** 仅增强版接口返回：成员统计 */
  meta?: {
    totalMemberCount?: number
    authorizedMemberCount?: number
    [key: string]: number | undefined
  }
  [key: string]: unknown
}

/** 网络成员对象。对应 /controller/network/{nwid}/member/{id}。 */
export interface ZtMember {
  /** 10 位十六进制成员地址 */
  id: string
  /** 同 id */
  address: string
  /** 所属网络 ID */
  nwid?: string
  /** 成员备注名（注意：ztncui 的 name 存于本地，不在控制器里） */
  name?: string
  /** 是否已授权 */
  authorized?: boolean
  /** 是否豁免 SSO 认证 */
  ssoExempt?: boolean
  /** 是否允许作为网桥 */
  activeBridge?: boolean
  /** 是否关闭自动分配 IP */
  noAutoAssignIps?: boolean
  /** 已分配的 IP 列表 */
  ipAssignments?: string[]
  /** 成员标签，格式为 [tagId, value] */
  tags?: Array<[number, number]>
  /** 成员能力 ID 列表 */
  capabilities?: number[]
  /** 成员创建时间（Unix 毫秒） */
  creationTime?: number
  /** 配置修订版本号 */
  revision?: number
  /** 最后授权时间（Unix 毫秒） */
  lastAuthorizedTime?: number
  /** 最后取消授权时间（Unix 毫秒） */
  lastDeauthorizedTime?: number
  /** 最后授权凭据类型；默认值为 null */
  lastAuthorizedCredentialType?: string | null
  /** 最后授权凭据内容；默认值为 null */
  lastAuthorizedCredential?: unknown
  /** SSO 认证过期时间 */
  authenticationExpiryTime?: number
  /** SSO 认证地址（controller 返回时会清除，通常不可见） */
  authenticationURL?: string
  /** 客户端版本信息 */
  vMajor?: number
  vMinor?: number
  vRev?: number
  vProto?: number
  /** 远程 trace 目标；默认值为 null */
  remoteTraceTarget?: string | null
  /** 远程 trace 级别 */
  remoteTraceLevel?: number
  /** 对象类型，固定为 member */
  objtype?: 'member'
  [key: string]: unknown
}

/** Peer 的物理通信路径。 */
export interface ZtPeerPath {
  /** 物理地址，例如 103.195.103.66/9993 */
  address: string
  /** 最后一次发送时间 */
  lastSend?: number
  /** 最后一次接收时间 */
  lastReceive?: number
  /** 路径是否活跃 */
  active?: boolean
  /** 路径是否已过期 */
  expired?: boolean
  /** 是否为当前首选路径 */
  preferred?: boolean
  /** 可信路径 ID，非 0 表示不加密 */
  trustedPathId?: number
  /** 本地端口，实测通常为 0 */
  localPort?: number
  /** 本地 socket 句柄（内部值） */
  localSocket?: number
  [key: string]: unknown
}

/** Peer 连接对象。对应 /peer 与 /peer/{id}。 */
export interface ZtPeer {
  /** 10 位十六进制 ZeroTier 地址 */
  address: string
  /** 客户端版本字符串 */
  version?: string
  versionMajor?: number
  versionMinor?: number
  versionRev?: number
  /** 延迟（毫秒），-1 表示未知 */
  latency?: number
  /** 节点角色：LEAF / PLANET / ROOT / UPSTREAM */
  role?: string
  /** 是否处于 Bond 聚合链路中 */
  isBonded?: boolean
  /** 是否通过 TCP 隧道中转 */
  tunneled?: boolean
  /** 当前活跃路径 */
  paths?: ZtPeerPath[]
  [key: string]: unknown
}

/** Moon 对象。对应 /moon 与 /moon/{id}。 */
export interface ZtMoon {
  /** Moon 的 16 位 ID */
  id: string
  /** 根节点定义列表 */
  roots?: Array<{
    identity?: string
    /** 历史字段名 */
    endpoints?: string[]
    /** 1.14.1 实际使用的稳定端点字段 */
    stableEndpoints?: string[]
    [key: string]: unknown
  }>
  /** World 签名 */
  signature?: string
  /** 更新签名者公钥 */
  updatesMustBeSignedBy?: string
  /** 是否仍在等待签名 */
  waiting?: boolean
  /** World 时间戳 */
  timestamp?: number
  [key: string]: unknown
}

/** 节点运行状态。对应 GET /status。 */
export interface ZtStatus {
  /** 本节点 10 位十六进制地址 */
  address: string
  /** 本节点公钥身份 */
  publicIdentity?: string
  /** 是否至少有一个上游节点可达 */
  online: boolean
  /** 是否正在使用 TCP 回退中继 */
  tcpFallbackActive?: boolean
  /** 版本字符串，例如 1.14.1 */
  version: string
  versionMajor: number
  versionMinor: number
  versionRev: number
  versionBuild?: number
  /** 节点当前时钟（Unix 毫秒） */
  clock: number
  /** Planet World ID */
  planetWorldId?: number
  /** Planet World 时间戳 */
  planetWorldTimestamp?: number
  /** 本地配置副本 */
  config?: ZtConfig
}

/** 健康检查结果。对应 GET /health，无需鉴权。 */
export interface ZtHealth {
  online: boolean
  version: string
  versionMajor: number
  versionMinor: number
  versionRev: number
  versionBuild?: number
  clock: number
}

/** local.conf 中的 settings 段。 */
export interface LocalSettings {
  /** 允许访问管理 API 的网段列表 */
  allowManagementFrom?: string[]
  /** 主监听端口 */
  primaryPort?: number
  /** 次级端口 */
  secondaryPort?: number
  /** 三级端口 */
  tertiaryPort?: number
  /** 是否尝试 UPnP / NAT-PMP 端口映射 */
  portMappingEnabled?: boolean
  /** 是否允许次级端口 */
  allowSecondaryPort?: boolean
  /** 是否允许 TCP 回退中继 */
  allowTcpFallbackRelay?: boolean
  /** 是否强制使用 TCP 中继 */
  forceTcpRelay?: boolean
  /** 软件更新策略 */
  softwareUpdate?: 'apply' | 'download' | 'disable'
  /** 软件更新通道 */
  softwareUpdateChannel?: 'release' | 'beta'
  /** 排除 ZeroTier 流量的网卡名前缀 */
  interfacePrefixBlacklist?: string[]
  /** 绑定的 IP 列表 */
  bind?: string[]
  /** 是否开启指标采集 */
  enableMetrics?: boolean
  /** 实际监听地址（只读） */
  listeningOn?: string[]
  /** 对外公布的公网地址（只读） */
  surfaceAddresses?: string[]
  /** 数据目录（只读） */
  homeDir?: string
  [key: string]: unknown
}

/** 本地配置对象。对应 GET /config。 */
export interface ZtConfig {
  settings?: LocalSettings
  physical?: Record<string, unknown>
  virtual?: Record<string, unknown>
  [key: string]: unknown
}

/** 本节点加入的网络（membership）。对应 /network/{nwid}。 */
export interface ZtLocalNetwork {
  id: string
  nwid: string
  mac?: string
  name?: string
  status?: string
  type?: 'PUBLIC' | 'PRIVATE'
  mtu?: number
  dhcp?: boolean
  bridge?: boolean
  broadcastEnabled?: boolean
  portError?: number
  netconfRevision?: number
  assignedAddresses?: string[]
  routes?: ZtRoute[]
  portDeviceName?: string
  allowManaged?: boolean
  allowGlobal?: boolean
  allowDefault?: boolean
  allowDNS?: boolean
  [key: string]: unknown
}

/** Bond 聚合链路状态。对应 /bond/show/{id}。 */
export interface ZtBond extends ZtPeer {
  isBonded: true
  bond?: Record<string, unknown>
}

/** 增强版列表接口统一返回结构。 */
export interface UnstableList<T> {
  /** 完整对象列表 */
  data: T[]
  /** 统计信息，键随接口不同而变化 */
  meta: Record<string, number>
}

/** 成员列表简化映射：成员 ID -> revision。 */
export type MemberMap = Record<string, number>

/** 创建或修改网络时的请求体。 */
export interface NetworkPayload {
  name?: string
  private?: boolean
  enableBroadcast?: boolean
  multicastLimit?: number
  mtu?: number
  routes?: ZtRoute[]
  ipAssignmentPools?: ZtIpPool[]
  v4AssignMode?: ZtAssignMode | string
  v6AssignMode?: ZtAssignMode | string
  dns?: ZtDnsConfig
  rules?: ZtRule[]
  rulesSource?: string
  capabilities?: ZtCapability[]
  tags?: ZtTag[]
  relays?: string[]
  authTokens?: Record<string, number> | Array<number | null>
  ssoEnabled?: boolean
  ssoConfig?: ZtSsoConfig
  clientId?: string
  authorizationEndpoint?: string
  [key: string]: unknown
}

/** 创建或修改成员时的请求体。 */
export interface MemberPayload {
  authorized?: boolean
  ssoExempt?: boolean
  activeBridge?: boolean
  noAutoAssignIps?: boolean
  ipAssignments?: string[]
  tags?: Array<[number, number]>
  capabilities?: number[]
  name?: string
  authenticationExpiryTime?: number
  authenticationURL?: string
  remoteTraceTarget?: string | null
  remoteTraceLevel?: number
  [key: string]: unknown
}

/** 部署或更新 Moon 时的请求体。 */
export type MoonPayload = Record<string, unknown>

/** 写回 local.conf settings 的请求体。 */
export type SettingsPayload = Partial<LocalSettings>
