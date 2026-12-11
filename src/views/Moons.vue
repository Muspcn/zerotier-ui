<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useNodeStore } from '@/stores/node'
import { useResponsive } from '@/composables/useResponsive'
import { formatTime } from '@/utils/format'

const { t } = useI18n()
const nodeStore = useNodeStore()
const { isMobile } = useResponsive()

const dialogVisible = ref(false)
const form = reactive({ id: '', seed: '' })

onMounted(() => nodeStore.fetchMoons())

async function addMoon(): Promise<void> {
  if (!form.id.trim()) return
  await nodeStore.addMoon(form.id.trim(), form.seed.trim() ? { seed: form.seed.trim() } : {})
  dialogVisible.value = false
  form.id = ''
  form.seed = ''
  ElMessage.success(t('common.saved'))
  await nodeStore.fetchMoons()
}

async function removeMoon(id: string): Promise<void> {
  try {
    await ElMessageBox.confirm(t('moons.confirmRemove'), t('common.delete'), { type: 'warning' })
  } catch {
    return
  }
  await nodeStore.removeMoon(id)
  await nodeStore.fetchMoons()
}
</script>

<template>
  <div>
    <div class="page-header">
      <div>
        <h1 class="page-title">{{ t('moons.title') }}</h1>
        <p class="page-subtitle">{{ t('moons.count', { n: nodeStore.moons.length }) }}</p>
      </div>
      <el-button type="primary" @click="dialogVisible = true">{{ t('moons.add') }}</el-button>
    </div>

    <div v-if="!isMobile && nodeStore.moons.length" class="page-card">
      <el-table :data="nodeStore.moons" style="width: 100%">
        <el-table-column :label="t('moons.moonId')" min-width="220">
          <template #default="{ row }"><span class="mono">{{ row.id }}</span></template>
        </el-table-column>
        <el-table-column :label="t('moons.updatedAt')" width="200">
          <template #default="{ row }"><span class="meta">{{ formatTime(Number(row.timestamp) || undefined) }}</span></template>
        </el-table-column>
        <el-table-column :label="t('common.actions')" width="110" align="right">
          <template #default="{ row }">
            <el-button link type="danger" @click="removeMoon(row.id)">{{ t('moons.remove') }}</el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <div v-else-if="nodeStore.moons.length" class="card-grid">
      <div v-for="moon in nodeStore.moons" :key="moon.id" class="card">
        <div class="stat-label">{{ t('moons.moonId') }}</div>
        <div class="mono" style="margin-top: 6px">{{ moon.id }}</div>
        <div class="meta" style="margin-top: 8px">{{ formatTime(Number(moon.timestamp) || undefined) }}</div>
        <el-button size="small" type="danger" plain style="margin-top: 16px" @click="removeMoon(moon.id)">
          {{ t('moons.remove') }}
        </el-button>
      </div>
    </div>

    <div v-else class="page-card empty-state">
      <span class="dot dot--off" />
      <span>{{ t('moons.empty') }}</span>
    </div>

    <el-dialog v-model="dialogVisible" :title="t('moons.addTitle')" width="440px">
      <el-form :model="form" label-width="100px">
        <el-form-item :label="t('moons.moonId')">
          <el-input v-model="form.id" placeholder="0x..." />
        </el-form-item>
        <el-form-item :label="t('moons.seed')">
          <el-input v-model="form.seed" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">{{ t('common.cancel') }}</el-button>
        <el-button type="primary" @click="addMoon">{{ t('common.confirm') }}</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.empty-state {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 56px 20px;
  color: var(--zt-muted);
  font-size: 14px;
}
</style>
