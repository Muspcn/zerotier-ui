import { defineStore } from 'pinia'
import { ref } from 'vue'
import * as nodeApi from '@/api/node'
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

/** 节点运行状态与本地配置的全局状态。 */
export const useNodeStore = defineStore('node', () => {
  const status = ref<ZtStatus | null>(null)
  const health = ref<ZtHealth | null>(null)
  const peers = ref<ZtPeer[]>([])
  const moons = ref<ZtMoon[]>([])
  const metrics = ref('')
  const config = ref<ZtConfig | null>(null)
  const localNetworks = ref<ZtLocalNetwork[]>([])
  const bond = ref<ZtBond | null>(null)
  const loading = ref(false)

  async function fetchStatus(): Promise<ZtStatus> {
    status.value = await nodeApi.getStatus()
    return status.value
  }

  async function fetchHealth(): Promise<ZtHealth> {
    health.value = await nodeApi.getHealth()
    return health.value
  }

  async function fetchPeers(): Promise<ZtPeer[]> {
    peers.value = await nodeApi.listPeers()
    return peers.value
  }

  async function fetchMoons(): Promise<ZtMoon[]> {
    moons.value = await nodeApi.listMoons()
    return moons.value
  }

  async function fetchMetrics(): Promise<string> {
    metrics.value = await nodeApi.getMetrics()
    return metrics.value
  }

  async function fetchConfig(): Promise<ZtConfig> {
    config.value = await nodeApi.getConfig()
    return config.value
  }

  async function updateSettings(payload: SettingsPayload): Promise<ZtConfig> {
    config.value = await nodeApi.updateSettings(payload)
    return config.value
  }

  async function fetchLocalNetworks(): Promise<ZtLocalNetwork[]> {
    localNetworks.value = await nodeApi.listLocalNetworks()
    return localNetworks.value
  }

  async function joinNetwork(nwid: string) {
    return nodeApi.joinNetwork(nwid)
  }

  async function leaveNetwork(nwid: string) {
    return nodeApi.leaveNetwork(nwid)
  }

  async function fetchBond(id: string): Promise<ZtBond> {
    bond.value = await nodeApi.getBond(id)
    return bond.value
  }

  async function rotateBond(id: string) {
    return nodeApi.rotateBond(id)
  }

  async function setBondMtu(mtu: number, name: string, address: string) {
    return nodeApi.setBondMtu(mtu, name, address)
  }

  async function addMoon(id: string, payload: MoonPayload = {}) {
    return nodeApi.addMoon(id, payload)
  }

  async function removeMoon(id: string) {
    return nodeApi.deleteMoon(id)
  }

  /** 刷新概览所需的核心数据。 */
  async function refreshAll(): Promise<void> {
    loading.value = true
    try {
      await Promise.all([fetchStatus(), fetchHealth(), fetchPeers(), fetchMoons()])
    } finally {
      loading.value = false
    }
  }

  return {
    status,
    health,
    peers,
    moons,
    metrics,
    config,
    localNetworks,
    bond,
    loading,
    fetchStatus,
    fetchHealth,
    fetchPeers,
    fetchMoons,
    fetchMetrics,
    fetchConfig,
    updateSettings,
    fetchLocalNetworks,
    joinNetwork,
    leaveNetwork,
    fetchBond,
    rotateBond,
    setBondMtu,
    addMoon,
    removeMoon,
    refreshAll
  }
})
