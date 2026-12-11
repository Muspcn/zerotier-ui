<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useNetworkStore } from '@/stores/network'
import { useResponsive } from '@/composables/useResponsive'
import { shortAddress, formatTime } from '@/utils/format'
import * as adminApi from '@/api/admin'
import type { ZtIpPool, ZtMember, ZtRoute } from '@/types'

const { t } = useI18n()
const route = useRoute()
const store = useNetworkStore()
const { isMobile } = useResponsive()
const nwid = String(route.params.nwid ?? '')

const activeTab = ref('basic')
const memberNames = ref<Record<string, string>>({})

const settingsForm = reactive({
  name: '',
  private: true,
  v4zt: false,
  v6zt: false,
  v6rfc4193: false,
  v6plane: false,
  dnsDomain: '',
  dnsServers: ''
})
const easyForm = reactive({ cidr: '', poolStart: '', poolEnd: '' })
const poolForm = reactive({ start: '', end: '' })
const routeForm = reactive({ target: '', via: '' })

const dnsDomain = computed(() => {
  const dns = store.current?.dns
  return Array.isArray(dns) ? '-' : dns?.domain || '-'
})

const authorizedCount = computed(() =>
  (store.members || []).filter((m) => m.authorized).length
)

onMounted(async () => {
  await refresh()
  memberNames.value = await adminApi.listMemberNames()
})

async function refresh(): Promise<void> {
  await store.fetchNetwork(nwid)
  await store.fetchMembers(nwid)
  syncSettingsForm()
}

function syncSettingsForm(): void {
  const net = store.current
  if (!net) return
  settingsForm.name = net.name || ''
  settingsForm.private = net.private ?? true
  settingsForm.v4zt = net.v4AssignMode?.zt ?? false
  settingsForm.v6zt = net.v6AssignMode?.zt ?? false
  settingsForm.v6rfc4193 = net.v6AssignMode?.rfc4193 ?? false
  settingsForm.v6plane = net.v6AssignMode?.['6plane'] ?? false
  settingsForm.dnsDomain = Array.isArray(net.dns) ? '' : net.dns?.domain || ''
  settingsForm.dnsServers = Array.isArray(net.dns) ? '' : (net.dns?.servers || []).join('\n')
}

async function saveSettings(): Promise<void> {
  await store.updateNetwork(nwid, {
    name: settingsForm.name,
    private: settingsForm.private,
    v4AssignMode: { zt: settingsForm.v4zt },
    v6AssignMode: {
      zt: settingsForm.v6zt,
      rfc4193: settingsForm.v6rfc4193,
      '6plane': settingsForm.v6plane
    },
    dns: {
      domain: settingsForm.dnsDomain,
      servers: settingsForm.dnsServers.split('\n').map((s) => s.trim()).filter(Boolean)
    }
  })
  ElMessage.success(t('common.saved'))
  await refresh()
}

async function applyEasySetup(): Promise<void> {
  await store.updateNetwork(nwid, {
    routes: [{ target: easyForm.cidr, via: null }],
    ipAssignmentPools: [{ ipRangeStart: easyForm.poolStart, ipRangeEnd: easyForm.poolEnd }],
    v4AssignMode: { zt: true }
  })
  ElMessage.success(t('common.saved'))
  await refresh()
}

async function addPool(): Promise<void> {
  const pools: ZtIpPool[] = [...(store.current?.ipAssignmentPools || [])]
  pools.push({ ipRangeStart: poolForm.start, ipRangeEnd: poolForm.end })
  await store.updateNetwork(nwid, { ipAssignmentPools: pools })
  poolForm.start = ''
  poolForm.end = ''
  await refresh()
}

async function removePool(index: number): Promise<void> {
  const pools = [...(store.current?.ipAssignmentPools || [])]
  pools.splice(index, 1)
  await store.updateNetwork(nwid, { ipAssignmentPools: pools })
  await refresh()
}

async function addRoute(): Promise<void> {
  const routes: ZtRoute[] = [...(store.current?.routes || [])]
  routes.push({ target: routeForm.target, via: routeForm.via || null })
  await store.updateNetwork(nwid, { routes })
  routeForm.target = ''
  routeForm.via = ''
  await refresh()
}

async function removeRoute(index: number): Promise<void> {
  const routes = [...(store.current?.routes || [])]
  routes.splice(index, 1)
  await store.updateNetwork(nwid, { routes })
  await refresh()
}

async function setMemberName(member: ZtMember): Promise<void> {
  try {
    const { value } = await ElMessageBox.prompt(t('networkDetail.memberName'), t('networkDetail.memberName'), {
      inputValue: memberNames.value[member.id] || ''
    })
    await adminApi.setMemberName(member.id, value || '')
    memberNames.value[member.id] = value || ''
  } catch {
    // 用户取消
  }
}

async function toggleAuthorized(member: ZtMember): Promise<void> {
  await store.updateMember(nwid, member.id, { authorized: !member.authorized })
  await store.fetchMembers(nwid)
}

async function toggleBridge(member: ZtMember): Promise<void> {
  await store.updateMember(nwid, member.id, { activeBridge: !member.activeBridge })
  await store.fetchMembers(nwid)
}

async function assignIp(member: ZtMember): Promise<void> {
  try {
    const { value } = await ElMessageBox.prompt(t('networkDetail.assignIp'), t('networkDetail.assignIp'))
    if (!value) return
    await store.updateMember(nwid, member.id, {
      ipAssignments: [...(member.ipAssignments || []), value]
    })
    await store.fetchMembers(nwid)
  } catch {
    // 用户取消
  }
}

async function removeIp(member: ZtMember, index: number): Promise<void> {
  const ips = [...(member.ipAssignments || [])]
  ips.splice(index, 1)
  await store.updateMember(nwid, member.id, { ipAssignments: ips })
  await store.fetchMembers(nwid)
}

async function deleteMember(member: ZtMember): Promise<void> {
  try {
    await ElMessageBox.confirm(t('networkDetail.confirmDeleteMember'), t('common.delete'), { type: 'warning' })
  } catch {
    return
  }
  await store.deleteMember(nwid, member.id)
  await adminApi.deleteMemberName(member.id)
  delete memberNames.value[member.id]
  await store.fetchMembers(nwid)
}
</script>

<template>
  <div>
    <div class="page-header">
      <div>
        <h1 class="page-title">{{ store.current?.name || t('networkDetail.title') }}</h1>
        <p class="page-subtitle meta">{{ nwid }}</p>
      </div>
      <div class="status">
        <span class="dot" :class="store.current?.private ? 'dot--warn' : 'dot--on'" />
        <span>{{ store.current?.private ? t('networkDetail.private') : t('networks.nwid') }}</span>
      </div>
    </div>

    <el-tabs v-model="activeTab" class="detail-tabs">
      <el-tab-pane :label="t('networkDetail.basic')" name="basic">
        <div class="page-card">
          <div class="panel-head">
            <span class="panel-head__title">{{ t('networkDetail.basic') }}</span>
          </div>
          <div class="panel-body details-grid">
            <div class="kv-row"><span class="kv-row__key">{{ t('networkDetail.private') }}</span><span class="kv-row__val">{{ store.current?.private ? t('common.yes') : t('common.no') }}</span></div>
            <div class="kv-row"><span class="kv-row__key">{{ t('networkDetail.mtu') }}</span><span class="kv-row__val mono">{{ store.current?.mtu }}</span></div>
            <div class="kv-row"><span class="kv-row__key">{{ t('networkDetail.broadcast') }}</span><span class="kv-row__val">{{ store.current?.enableBroadcast ? t('common.enabled') : t('common.disabled') }}</span></div>
            <div class="kv-row"><span class="kv-row__key">{{ t('networkDetail.creationTime') }}</span><span class="kv-row__val meta">{{ formatTime(Number(store.current?.creationTime) || undefined) }}</span></div>
            <div class="kv-row"><span class="kv-row__key">{{ t('networkDetail.v4Assign') }}</span><span class="kv-row__val">{{ store.current?.v4AssignMode?.zt ? t('common.enabled') : t('common.disabled') }}</span></div>
            <div class="kv-row"><span class="kv-row__key">{{ t('networkDetail.dns') }}</span><span class="kv-row__val">{{ dnsDomain }}</span></div>
            <div class="kv-row"><span class="kv-row__key">{{ t('networkDetail.sso') }}</span><span class="kv-row__val">{{ store.current?.ssoEnabled ? t('common.enabled') : t('common.disabled') }}</span></div>
          </div>
        </div>
      </el-tab-pane>

      <el-tab-pane :label="t('networkDetail.settings')" name="settings">
        <div class="page-card">
          <div class="panel-head"><span class="panel-head__title">{{ t('networkDetail.settings') }}</span></div>
          <div class="panel-body">
            <el-form :model="settingsForm" :label-width="isMobile ? '120px' : '160px'" label-position="right">
              <el-form-item :label="t('networkDetail.networkName')">
                <el-input v-model="settingsForm.name" />
              </el-form-item>
              <el-form-item :label="t('networkDetail.private')">
                <el-switch v-model="settingsForm.private" />
              </el-form-item>
              <el-form-item :label="t('networkDetail.v4')">
                <el-switch v-model="settingsForm.v4zt" />
              </el-form-item>
              <el-form-item :label="t('networkDetail.v6Zt')">
                <el-switch v-model="settingsForm.v6zt" />
              </el-form-item>
              <el-form-item :label="t('networkDetail.v6Rfc4193')">
                <el-switch v-model="settingsForm.v6rfc4193" />
              </el-form-item>
              <el-form-item :label="t('networkDetail.v6Plane')">
                <el-switch v-model="settingsForm.v6plane" />
              </el-form-item>
              <el-form-item :label="t('networkDetail.dnsDomain')">
                <el-input v-model="settingsForm.dnsDomain" />
              </el-form-item>
              <el-form-item :label="t('networkDetail.dnsServers')">
                <el-input v-model="settingsForm.dnsServers" type="textarea" :rows="3" />
              </el-form-item>
              <el-form-item>
                <el-button type="primary" @click="saveSettings">{{ t('common.save') }}</el-button>
              </el-form-item>
            </el-form>
          </div>
        </div>

        <div class="section-label">{{ t('networkDetail.easySetup') }}</div>
        <div class="page-card">
          <div class="panel-head"><span class="panel-head__title">{{ t('networkDetail.easySetup') }}</span></div>
          <div class="panel-body">
            <el-form :model="easyForm" :label-width="isMobile ? '120px' : '160px'" label-position="right">
              <el-form-item :label="t('networkDetail.networkCidr')">
                <el-input v-model="easyForm.cidr" placeholder="10.0.0.0/24" />
              </el-form-item>
              <el-form-item :label="t('networkDetail.poolStart')">
                <el-input v-model="easyForm.poolStart" placeholder="10.0.0.1" />
              </el-form-item>
              <el-form-item :label="t('networkDetail.poolEnd')">
                <el-input v-model="easyForm.poolEnd" placeholder="10.0.0.254" />
              </el-form-item>
              <el-form-item>
                <el-button type="primary" @click="applyEasySetup">{{ t('networkDetail.easyApply') }}</el-button>
              </el-form-item>
            </el-form>
          </div>
        </div>

        <div class="section-label">{{ t('networkDetail.ipPools') }} / {{ t('networkDetail.routes') }}</div>
        <div class="split-grid">
          <div class="page-card">
            <div class="panel-head"><span class="panel-head__title">{{ t('networkDetail.ipPools') }}</span></div>
            <div class="panel-body">
              <div v-for="(pool, index) in store.current?.ipAssignmentPools || []" :key="index" class="list-row">
                <span class="mono">{{ pool.ipRangeStart }} - {{ pool.ipRangeEnd }}</span>
                <el-button link type="danger" @click="removePool(index)">{{ t('networkDetail.remove') }}</el-button>
              </div>
              <div v-if="!(store.current?.ipAssignmentPools || []).length" class="row-empty">{{ t('common.empty') }}</div>
              <div class="inline-form">
                <el-input v-model="poolForm.start" :placeholder="t('networkDetail.start')" />
                <el-input v-model="poolForm.end" :placeholder="t('networkDetail.end')" />
                <el-button @click="addPool">{{ t('networkDetail.add') }}</el-button>
              </div>
            </div>
          </div>

          <div class="page-card">
            <div class="panel-head"><span class="panel-head__title">{{ t('networkDetail.routes') }}</span></div>
            <div class="panel-body">
              <div v-for="(rt, index) in store.current?.routes || []" :key="index" class="list-row">
                <span class="mono">{{ rt.target }}{{ rt.via ? ` via ${rt.via}` : '' }}</span>
                <el-button link type="danger" @click="removeRoute(index)">{{ t('networkDetail.remove') }}</el-button>
              </div>
              <div v-if="!(store.current?.routes || []).length" class="row-empty">{{ t('common.empty') }}</div>
              <div class="inline-form">
                <el-input v-model="routeForm.target" :placeholder="t('networkDetail.target')" />
                <el-input v-model="routeForm.via" :placeholder="t('networkDetail.via')" />
                <el-button @click="addRoute">{{ t('networkDetail.add') }}</el-button>
              </div>
            </div>
          </div>
        </div>
      </el-tab-pane>

      <el-tab-pane :label="t('networkDetail.members')" name="members">
        <div class="page-card">
          <div class="panel-head">
            <span class="panel-head__title">{{ t('networkDetail.members') }}</span>
            <span class="meta">{{ authorizedCount }} / {{ store.members.length }} {{ t('networks.authorized').toLowerCase() }}</span>
          </div>
          <el-table :data="store.members" style="width: 100%">
            <el-table-column :label="t('networkDetail.memberId')" min-width="150">
              <template #default="{ row }"><span class="mono">{{ shortAddress(row.id) }}</span></template>
            </el-table-column>
            <el-table-column :label="t('networkDetail.memberName')" min-width="130">
              <template #default="{ row }">
                <el-button link type="primary" @click="setMemberName(row as ZtMember)">
                  {{ memberNames[row.id] || t('networkDetail.name') }}
                </el-button>
              </template>
            </el-table-column>
            <el-table-column :label="t('networkDetail.authorized')" width="110">
              <template #default="{ row }">
                <span class="status">
                  <span class="dot" :class="row.authorized ? 'dot--on' : 'dot--off'" />
                  <span>{{ row.authorized ? t('networkDetail.authorizedYes') : t('networkDetail.authorizedNo') }}</span>
                </span>
              </template>
            </el-table-column>
            <el-table-column :label="t('networkDetail.activeBridge')" width="100">
              <template #default="{ row }">
                <el-switch :model-value="!!row.activeBridge" @change="toggleBridge(row as ZtMember)" />
              </template>
            </el-table-column>
            <el-table-column :label="t('networkDetail.ipAssignments')" min-width="180">
              <template #default="{ row }">
                <div v-for="(ip, index) in row.ipAssignments || []" :key="index" class="list-row">
                  <span class="mono">{{ ip }}</span>
                  <el-button link type="danger" @click="removeIp(row as ZtMember, Number(index))">×</el-button>
                </div>
                <el-button link type="primary" @click="assignIp(row as ZtMember)">+ {{ t('networkDetail.assignIp') }}</el-button>
              </template>
            </el-table-column>
            <el-table-column :label="t('common.actions')" width="170" align="right">
              <template #default="{ row }">
                <el-button link type="primary" @click="toggleAuthorized(row as ZtMember)">
                  {{ row.authorized ? t('networkDetail.deauthorize') : t('networkDetail.authorize') }}
                </el-button>
                <el-button link type="danger" @click="deleteMember(row as ZtMember)">{{ t('common.delete') }}</el-button>
              </template>
            </el-table-column>
          </el-table>
          <div v-if="!store.members.length" class="row-empty row-empty--pad">{{ t('common.empty') }}</div>
        </div>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<style scoped>
.detail-tabs :deep(.el-tabs__header) {
  margin-bottom: 24px;
}
.detail-tabs :deep(.el-tabs__item) {
  font-size: 14px;
  font-weight: 400;
}
.detail-tabs :deep(.el-tabs__item.is-active) {
  font-weight: 500;
}

.details-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  column-gap: 48px;
}

.split-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.list-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 8px 0;
  border-bottom: 1px solid var(--zt-border);
  font-size: 13px;
}
.list-row:last-child {
  border-bottom: none;
}

.inline-form {
  display: flex;
  gap: 8px;
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid var(--zt-border);
}

.row-empty {
  padding: 16px 0;
  color: var(--zt-muted);
  font-size: 13px;
}
.row-empty--pad {
  padding: 40px;
  text-align: center;
}

@media (max-width: 1080px) {
  .split-grid {
    grid-template-columns: 1fr;
  }
}
@media (max-width: 768px) {
  .details-grid {
    grid-template-columns: 1fr;
    column-gap: 0;
  }
  .inline-form {
    flex-wrap: wrap;
  }
}
</style>
