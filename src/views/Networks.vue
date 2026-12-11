<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useNetworkStore } from '@/stores/network'
import { useResponsive } from '@/composables/useResponsive'
import { shortAddress } from '@/utils/format'

const { t } = useI18n()
const router = useRouter()
const store = useNetworkStore()
const { isMobile } = useResponsive()

const dialogVisible = ref(false)
const form = reactive({ name: '' })

onMounted(() => store.fetchNetworks())

async function createNetwork(): Promise<void> {
  if (!form.name.trim()) return
  await store.createNetwork({ name: form.name.trim() })
  dialogVisible.value = false
  form.name = ''
  ElMessage.success(t('common.saved'))
  await store.fetchNetworks()
}

async function removeNetwork(nwid: string): Promise<void> {
  try {
    await ElMessageBox.confirm(t('networks.confirmDelete'), t('common.delete'), { type: 'warning' })
  } catch {
    return
  }
  await store.deleteNetwork(nwid)
  await store.fetchNetworks()
}
</script>

<template>
  <div>
    <div class="page-header">
      <div>
        <h1 class="page-title">{{ t('networks.title') }}</h1>
        <p class="page-subtitle">{{ t('networks.count', { n: store.networks.length }) }}</p>
      </div>
      <el-button type="primary" @click="dialogVisible = true">{{ t('networks.create') }}</el-button>
    </div>

    <div v-if="!isMobile" class="page-card">
      <el-table :data="store.networks" v-loading="store.loading" style="width: 100%">
        <el-table-column :label="t('networks.name')" min-width="160">
          <template #default="{ row }">
            <span class="row-title">{{ row.name || t('networks.unnamed') }}</span>
          </template>
        </el-table-column>
        <el-table-column :label="t('networks.nwid')" min-width="180">
          <template #default="{ row }"><span class="mono">{{ row.nwid }}</span></template>
        </el-table-column>
        <el-table-column :label="t('networks.authorized')" width="110" align="right">
          <template #default="{ row }"><span class="num">{{ row.meta?.authorizedMemberCount || 0 }}</span></template>
        </el-table-column>
        <el-table-column :label="t('networks.members')" width="100" align="right">
          <template #default="{ row }"><span class="num">{{ row.meta?.totalMemberCount || 0 }}</span></template>
        </el-table-column>
        <el-table-column :label="t('common.actions')" width="150" align="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="router.push(`/networks/${row.nwid}`)">
              {{ t('networks.detail') }}
            </el-button>
            <el-button link type="danger" @click="removeNetwork(row.nwid)">
              {{ t('networks.delete') }}
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <div v-else class="card-grid">
      <div v-for="net in store.networks" :key="net.nwid" class="card">
        <div class="row-title">{{ net.name || t('networks.unnamed') }}</div>
        <div class="meta" style="margin-top: 4px">{{ net.nwid }}</div>
        <div class="kv-row" style="margin-top: 12px">
          <span class="kv-row__key">{{ t('networks.authorized') }}</span>
          <span class="kv-row__val">{{ net.meta?.authorizedMemberCount || 0 }} / {{ net.meta?.totalMemberCount || 0 }}</span>
        </div>
        <div style="display: flex; gap: 8px; margin-top: 16px">
          <el-button size="small" @click="router.push(`/networks/${net.nwid}`)">{{ t('networks.detail') }}</el-button>
          <el-button size="small" type="danger" plain @click="removeNetwork(net.nwid)">{{ t('networks.delete') }}</el-button>
        </div>
      </div>
    </div>

    <el-dialog v-model="dialogVisible" :title="t('networks.createTitle')" width="440px">
      <el-form :model="form" label-width="100px" @submit.prevent="createNetwork">
        <el-form-item :label="t('networks.name')">
          <el-input v-model="form.name" autofocus @keyup.enter="createNetwork" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">{{ t('common.cancel') }}</el-button>
        <el-button type="primary" @click="createNetwork">{{ t('common.confirm') }}</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.row-title {
  font-size: 14px;
  font-weight: 500;
  color: var(--zt-text);
}
.num {
  font-family: var(--zt-font-mono);
  font-variant-numeric: tabular-nums;
  color: var(--zt-text-2);
}
</style>
