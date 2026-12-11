<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useNodeStore } from '@/stores/node'
import { shortAddress } from '@/utils/format'

const { t } = useI18n()
const nodeStore = useNodeStore()

onMounted(() => {
  nodeStore.refreshAll()
  nodeStore.fetchMetrics()
})

const online = computed(() => !!nodeStore.health?.online)
const bonded = computed(() => nodeStore.peers.some((peer) => peer.isBonded))
</script>

<template>
  <div>
    <div class="page-header">
      <div>
        <h1 class="page-title">{{ t('monitor.title') }}</h1>
        <p class="page-subtitle">{{ nodeStore.peers.length }} peers</p>
      </div>
      <el-button :loading="nodeStore.loading" @click="nodeStore.refreshAll(); nodeStore.fetchMetrics()">
        {{ t('common.refresh') }}
      </el-button>
    </div>

    <!-- Health as quiet status lines, not a tag grid -->
    <div class="page-card">
      <div class="panel-head">
        <span class="panel-head__title">{{ t('monitor.health') }}</span>
        <span class="status">
          <span class="dot" :class="online ? 'dot--on' : 'dot--off'" />
          {{ online ? t('common.online') : t('common.offline') }}
        </span>
      </div>
      <div class="panel-body health-grid">
        <div>
          <div class="stat-label">{{ t('dashboard.version') }}</div>
          <div class="health-value mono">{{ nodeStore.health?.version || '—' }}</div>
        </div>
        <div>
          <div class="stat-label">{{ t('monitor.bond') }}</div>
          <div class="status" style="margin-top: 10px">
            <span class="dot" :class="bonded ? 'dot--on' : 'dot--off'" />
            <span>{{ bonded ? t('common.yes') : t('monitor.noBond') }}</span>
          </div>
        </div>
        <div>
          <div class="stat-label">{{ t('dashboard.peerCount') }}</div>
          <div class="health-value">{{ nodeStore.peers.length }}</div>
        </div>
      </div>
    </div>

    <div class="section-label">{{ t('monitor.peers') }}</div>
    <div class="page-card">
      <el-table :data="nodeStore.peers" style="width: 100%">
        <el-table-column :label="t('monitor.address')" min-width="160">
          <template #default="{ row }"><span class="mono">{{ shortAddress(row.address) }}</span></template>
        </el-table-column>
        <el-table-column prop="role" :label="t('monitor.role')" width="120" />
        <el-table-column :label="t('monitor.latency')" width="110" align="right">
          <template #default="{ row }"><span class="num">{{ row.latency }}</span></template>
        </el-table-column>
        <el-table-column :label="t('monitor.path')" min-width="200">
          <template #default="{ row }">
            <span class="meta">{{ row.paths?.[0]?.address || '—' }}</span>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <div class="section-label">{{ t('monitor.metrics') }}</div>
    <div class="page-card">
      <pre class="mono metrics">{{ nodeStore.metrics || t('common.empty') }}</pre>
    </div>
  </div>
</template>

<style scoped>
.health-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 24px;
}
.health-value {
  margin-top: 8px;
  font-size: 20px;
  font-weight: 500;
  color: var(--zt-text);
  font-variant-numeric: tabular-nums;
}
.num {
  font-family: var(--zt-font-mono);
  font-variant-numeric: tabular-nums;
  color: var(--zt-text-2);
}
.metrics {
  margin: 0;
  padding: 20px;
  max-height: 300px;
  overflow: auto;
  font-size: 12px;
  line-height: 1.6;
  color: var(--zt-text-2);
  background: #fafbfc;
  white-space: pre-wrap;
  word-break: break-word;
}
@media (max-width: 768px) {
  .health-grid {
    grid-template-columns: 1fr;
    gap: 20px;
  }
}
</style>
