import { defineStore } from 'pinia'
import { ref } from 'vue'
import * as controllerApi from '@/api/controller'
import type {
  ControllerInfo,
  MemberMap,
  MemberPayload,
  NetworkPayload,
  ZtMember,
  ZtNetwork
} from '@/types'

/** 网络与成员的全局状态，集中封装控制器接口调用。 */
export const useNetworkStore = defineStore('network', () => {
  const controllerInfo = ref<ControllerInfo | null>(null)
  const networks = ref<ZtNetwork[]>([])
  const networkIds = ref<string[]>([])
  const current = ref<ZtNetwork | null>(null)
  const members = ref<ZtMember[]>([])
  const memberRevisions = ref<MemberMap>({})
  const loading = ref(false)

  /** 获取控制器运行状态。 */
  async function fetchControllerInfo(): Promise<ControllerInfo> {
    controllerInfo.value = await controllerApi.getControllerInfo()
    return controllerInfo.value
  }

  /** 获取网络 ID 列表。 */
  async function fetchNetworkIds(): Promise<string[]> {
    networkIds.value = await controllerApi.listNetworks()
    return networkIds.value
  }

  /** 使用增强版接口获取完整网络列表。 */
  async function fetchNetworks(): Promise<ZtNetwork[]> {
    loading.value = true
    try {
      const result = await controllerApi.getUnstableNetworks()
      networks.value = result?.data ?? []
      return networks.value
    } finally {
      loading.value = false
    }
  }

  /** 获取单个网络详情。 */
  async function fetchNetwork(nwid: string): Promise<ZtNetwork> {
    loading.value = true
    try {
      current.value = await controllerApi.getNetwork(nwid)
      return current.value
    } finally {
      loading.value = false
    }
  }

  /** 使用增强版接口获取成员完整列表。 */
  async function fetchMembers(nwid: string): Promise<ZtMember[]> {
    const result = await controllerApi.getUnstableMembers(nwid)
    members.value = result?.data || []
    return members.value
  }

  /** 获取成员 ID 到 revision 的简化映射。 */
  async function fetchMemberRevisions(nwid: string): Promise<MemberMap> {
    memberRevisions.value = await controllerApi.listMembers(nwid)
    return memberRevisions.value
  }

  /** 获取单个成员详情。 */
  async function fetchMember(nwid: string, id: string): Promise<ZtMember> {
    return controllerApi.getMember(nwid, id)
  }

  /** 新方式创建网络。 */
  function createNetwork(payload: NetworkPayload) {
    return controllerApi.createNetwork(payload)
  }

  /** 旧方式创建网络（需要本节点地址）。 */
  function createNetworkLegacy(nodeAddress: string, payload: NetworkPayload = {}) {
    return controllerApi.createNetworkLegacy(nodeAddress, payload)
  }

  function updateNetwork(nwid: string, payload: NetworkPayload) {
    return controllerApi.updateNetwork(nwid, payload)
  }

  function deleteNetwork(nwid: string) {
    return controllerApi.deleteNetwork(nwid)
  }

  function updateMember(nwid: string, id: string, payload: MemberPayload) {
    return controllerApi.updateMember(nwid, id, payload)
  }

  function deleteMember(nwid: string, id: string) {
    return controllerApi.deleteMember(nwid, id)
  }

  return {
    controllerInfo,
    networks,
    networkIds,
    current,
    members,
    memberRevisions,
    loading,
    fetchControllerInfo,
    fetchNetworkIds,
    fetchNetworks,
    fetchNetwork,
    fetchMembers,
    fetchMemberRevisions,
    fetchMember,
    createNetwork,
    createNetworkLegacy,
    updateNetwork,
    deleteNetwork,
    updateMember,
    deleteMember
  }
})
