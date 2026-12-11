<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import type { EChartsCoreOption } from 'echarts/core'
import { useNodeStore } from '@/stores/node'
import { useNetworkStore } from '@/stores/network'
import TrafficChart from '@/components/charts/TrafficChart.vue'
import { shortAddress } from '@/utils/format'

const { t } = useI18n()
const nodeStore = useNodeStore()
const networkStore = useNetworkStore()

onMounted(() => {
  nodeStore.refreshAll()
  networkStore.fetchNetworks()
  networkStore.fetchControllerInfo()
})

const memberCount = computed(() =>
  networkStore.networks.reduce((sum, net) => sum + (net.meta?.totalMemberCount ?? 0), 0)
)

const online = computed(() => !!nodeStore.status?.online)

const stats = computed(() => [
  { label: t('dashboard.networkCount'), value: networkStore.networks.length, mono: true },
  { label: t('dashboard.memberCount'), value: memberCount.value, mono: true },
  { label: t('dashboard.peerCount'), value: nodeStore.peers.length, mono: true },
  { label: t('dashboard.moonCount'), value: nodeStore.moons.length, mono: true }
])

const accent = '#0e7490'
const gridLine = 'rgba(24, 34, 45, 0.07)'
const axisText = '#828b94'

const chartOption = computed<EChartsCoreOption>(() => ({
  animationDuration: 400,
  animationEasing: 'cubicOut',
  color: [accent],
  grid: { left: 44, right: 20, top: 20, bottom: 28 },
  tooltip: {
    trigger: 'axis',
    backgroundColor: '#ffffff',
    borderColor: 'rgba(24,34,45,0.09)',
    borderWidth: 1,
    textStyle: { color: '#1b2229', fontSize: 12 },
    axisPointer: { type: 'line', lineStyle: { color: gridLine } }
  },
  xAxis: {
    type: 'category',
    data: ['-5m', '-4m', '-3m', '-2m', '-1m', 'now'],
    boundaryGap: false,
    axisLine: { lineStyle: { color: gridLine } },
    axisTick: { show: false },
    axisLabel: {
      color: axisText,
      fontSize: 11,
      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
    }
  },
  yAxis: {
    type: 'value',
    name: 'ms',
    nameTextStyle: { color: axisText, fontSize: 11, align: 'left' },
    splitLine: { lineStyle: { color: gridLine } },
    axisLine: { show: false },
    axisTick: { show: false },
    axisLabel: {
      color: axisText,
      fontSize: 11,
      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
    }
  },
  series: [
    {
      name: t('monitor.latency'),
      type: 'line',
      smooth: 0.3,
      symbol: 'circle',
      symbolSize: 6,
      showSymbol: false,
      lineStyle: { width: 2, color: accent },
      itemStyle: { color: accent },
      areaStyle: {
        color: {
          type: 'linear',
          x: 0, y: 0, x2: 0, y2: 1,
          colorStops: [
            { offset: 0, color: 'rgba(14,116,144,0.12)' },
            { offset: 1, color: 'rgba(14,116,144,0)' }
          ]
        }
      },
      data: nodeStore.peers.slice(0, 6).map((peer) => Math.max(0, peer.latency || 0))
    }
  ]
}))
</script>

<template>
  <div>
    <div class="page-header">
      <div>
        <h1 class="page-title">{{ t('dashboard.title') }}</h1>
        <p class="page-subtitle">{{ t('dashboard.nodeAddress') }} · {{ shortAddress(nodeStore.status?.address) }}</p>
      </div>
      <el-button :loading="nodeStore.loading || networkStore.loading" @click="nodeStore.refreshAll(); networkStore.fetchNetworks()">
        {{ t('common.refresh') }}
      </el-button>
    </div>

    <!-- Node identity: the one polished moment, built from real state -->
    <div class="node-hero">
      <div>
        <div class="stat-label">{{ t('dashboard.nodeAddress') }}</div>
        <div class="node-hero__address">{{ nodeStore.status?.address || '—' }}</div>
      </div>
      <div class="node-hero__meta">
        <div class="status">
          <span class="dot" :class="online ? 'dot--on' : 'dot--off'" />
          <span>{{ online ? t('common.online') : t('common.offline') }}</span>
        </div>
        <div>{{ t('dashboard.version') }} <b>{{ nodeStore.status?.version || '—' }}</b></div>
      </div>
      <div class="node-hero__meta" style="margin-left: auto">
        <div class="status">
          <span class="dot" :class="networkStore.controllerInfo?.databaseReady ? 'dot--on' : 'dot--off'" />
          <span>{{ t('dashboard.controller') }}</span>
        </div>
        <div class="meta">{{ t('settings.databaseReady') }}: {{ networkStore.controllerInfo?.databaseReady ? t('common.yes') : t('common.no') }}</div>
      </div>
    </div>

    <!-- Compact numbers, one rhythm -->
    <div class="section-label">{{ t('dashboard.resources') }}</div>
    <div class="stat-row">
      <div v-for="item in stats" :key="item.label" class="card">
        <div class="stat-label">{{ item.label }}</div>
        <div class="stat-value" :class="{ mono: item.mono }">{{ item.value }}</div>
      </div>
    </div>

    <!-- One main chart -->
    <div class="page-card chart-panel">
      <div class="panel-head">
        <span class="panel-head__title">{{ t('dashboard.latencyChart') }}</span>
        <span class="meta">ms · {{ nodeStore.peers.length }} peers</span>
      </div>
      <div class="panel-body">
        <TrafficChart :option="chartOption" height="300px" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.chart-panel {
  margin-top: 32px;
}
</style>
