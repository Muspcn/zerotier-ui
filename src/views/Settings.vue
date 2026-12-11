<script setup lang="ts">
import { onMounted, reactive } from 'vue'
import { useI18n } from 'vue-i18n'
import { ElMessage } from 'element-plus'
import { useNodeStore } from '@/stores/node'
import { useNetworkStore } from '@/stores/network'

const { t } = useI18n()
const nodeStore = useNodeStore()
const networkStore = useNetworkStore()

const form = reactive({
  allowManagementFrom: '',
  primaryPort: undefined as number | undefined,
  portMappingEnabled: true
})

onMounted(async () => {
  await Promise.all([nodeStore.fetchConfig(), networkStore.fetchControllerInfo()])
  const settings = nodeStore.config?.settings || {}
  form.allowManagementFrom = (settings.allowManagementFrom || []).join(', ')
  form.primaryPort = settings.primaryPort ?? undefined
  form.portMappingEnabled = settings.portMappingEnabled ?? true
})

async function save(): Promise<void> {
  await nodeStore.updateSettings({
    allowManagementFrom: form.allowManagementFrom
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean),
    primaryPort: form.primaryPort,
    portMappingEnabled: form.portMappingEnabled
  })
  ElMessage.success(t('common.saved'))
}
</script>

<template>
  <div>
    <div class="page-header">
      <h1 class="page-title">{{ t('settings.title') }}</h1>
    </div>

    <div class="settings-grid">
      <div class="page-card form-panel">
        <div class="panel-head">
          <span class="panel-head__title">{{ t('settings.localSettings') }}</span>
        </div>
        <div class="panel-body">
          <el-form :model="form" label-width="160px" label-position="right">
            <el-form-item :label="t('settings.allowManagementFrom')">
              <el-input v-model="form.allowManagementFrom" :placeholder="t('settings.allowManagementFromTip')" />
            </el-form-item>
            <el-form-item :label="t('settings.primaryPort')">
              <el-input-number v-model="form.primaryPort" :min="1" :max="65535" controls-position="right" />
            </el-form-item>
            <el-form-item :label="t('settings.upnp')">
              <el-switch v-model="form.portMappingEnabled" />
            </el-form-item>
            <el-form-item>
              <el-button type="primary" @click="save">{{ t('common.save') }}</el-button>
            </el-form-item>
          </el-form>
        </div>
      </div>

      <div class="page-card">
        <div class="panel-head">
          <span class="panel-head__title">{{ t('dashboard.controller') }}</span>
          <span class="status">
            <span class="dot" :class="networkStore.controllerInfo?.databaseReady ? 'dot--on' : 'dot--off'" />
            <span>{{ t('settings.databaseReady') }}</span>
          </span>
        </div>
        <div class="panel-body">
          <div class="kv-row">
            <span class="kv-row__key">{{ t('settings.controllerVersion') }}</span>
            <span class="kv-row__val mono">{{ networkStore.controllerInfo?.apiVersion ?? '—' }}</span>
          </div>
          <div class="kv-row">
            <span class="kv-row__key">{{ t('settings.databaseReady') }}</span>
            <span class="kv-row__val">{{ networkStore.controllerInfo?.databaseReady ? t('common.yes') : t('common.no') }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.settings-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr);
  gap: 24px;
  align-items: start;
}
.form-panel {
  max-width: 720px;
}
@media (max-width: 1080px) {
  .settings-grid {
    grid-template-columns: 1fr;
  }
}
@media (max-width: 768px) {
  :deep(.el-form-item__label) {
    font-size: 13px;
  }
}
</style>
