<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { ElMessage } from 'element-plus'
import { listFiles, fileDownloadUrl } from '@/api/admin'
import type { DownloadableFile } from '@/types'
import { useResponsive } from '@/composables/useResponsive'
import { formatBytes, formatTime } from '@/utils/format'

const { t, locale } = useI18n()
const { isMobile } = useResponsive()

const files = ref<DownloadableFile[]>([])
const loading = ref(false)

async function load(): Promise<void> {
  loading.value = true
  try {
    files.value = await listFiles()
  } catch {
    // 错误提示由 API 拦截器统一处理
  } finally {
    loading.value = false
  }
}

function kindLabel(kind: DownloadableFile['kind']): string {
  return kind === 'planet' ? t('downloads.planet') : t('downloads.moon')
}

function download(file: DownloadableFile): void {
  const link = document.createElement('a')
  link.href = fileDownloadUrl(file.name)
  link.download = file.name
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  ElMessage.success(t('downloads.started', { name: file.name }))
}

function copyLink(file: DownloadableFile): void {
  const url = `${window.location.origin}${fileDownloadUrl(file.name)}`
  navigator.clipboard.writeText(url).then(
    () => ElMessage.success(t('downloads.copied')),
    () => ElMessage.error(t('downloads.copyFailed'))
  )
}

onMounted(load)
</script>

<template>
  <div>
    <div class="page-header">
      <div>
        <h1 class="page-title">{{ t('downloads.title') }}</h1>
        <p class="page-subtitle">{{ t('downloads.subtitle') }}</p>
      </div>
      <el-button :loading="loading" @click="load">{{ t('common.refresh') }}</el-button>
    </div>

    <el-alert type="info" :closable="false" show-icon class="download-tip">
      <template #title>{{ t('downloads.tip') }}</template>
    </el-alert>

    <!-- PC：表格 -->
    <div v-if="!isMobile && files.length" class="page-card">
      <el-table :data="files" style="width: 100%">
        <el-table-column :label="t('downloads.name')" min-width="240">
          <template #default="{ row }">
            <div class="file-name">
              <span class="dot" :class="row.kind === 'planet' ? 'dot--on' : 'dot--off'" />
              <span class="mono">{{ row.name }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column :label="t('downloads.type')" width="140">
          <template #default="{ row }">
            <el-tag :type="row.kind === 'planet' ? 'primary' : 'success'" size="small">
              {{ kindLabel(row.kind) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column :label="t('downloads.size')" width="130">
          <template #default="{ row }"><span class="meta">{{ formatBytes(row.size) }}</span></template>
        </el-table-column>
        <el-table-column :label="t('downloads.updatedAt')" width="200">
          <template #default="{ row }">
            <span class="meta">{{ formatTime(row.mtime, locale === 'en' ? 'en-US' : 'zh-CN') }}</span>
          </template>
        </el-table-column>
        <el-table-column :label="t('common.actions')" width="200" align="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="download(row)">{{ t('downloads.download') }}</el-button>
            <el-button link @click="copyLink(row)">{{ t('downloads.copyLink') }}</el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <!-- 移动端：卡片 -->
    <div v-else-if="files.length" class="card-grid">
      <div v-for="file in files" :key="file.name" class="card file-card">
        <div class="file-card__head">
          <span class="mono file-card__name">{{ file.name }}</span>
          <el-tag :type="file.kind === 'planet' ? 'primary' : 'success'" size="small">
            {{ kindLabel(file.kind) }}
          </el-tag>
        </div>
        <div class="meta" style="margin-top: 10px">
          {{ formatBytes(file.size) }} · {{ formatTime(file.mtime, locale === 'en' ? 'en-US' : 'zh-CN') }}
        </div>
        <div class="file-card__actions">
          <el-button type="primary" size="small" @click="download(file)">
            {{ t('downloads.download') }}
          </el-button>
          <el-button size="small" plain @click="copyLink(file)">{{ t('downloads.copyLink') }}</el-button>
        </div>
      </div>
    </div>

    <div v-else class="page-card empty-state">
      <span class="dot dot--off" />
      <span>{{ t('downloads.empty') }}</span>
    </div>
  </div>
</template>

<style scoped>
.download-tip {
  margin-bottom: 20px;
}
.file-name {
  display: flex;
  align-items: center;
  gap: 8px;
}
.file-card__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.file-card__name {
  font-size: 14px;
  word-break: break-all;
}
.file-card__actions {
  display: flex;
  gap: 10px;
  margin-top: 16px;
}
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
