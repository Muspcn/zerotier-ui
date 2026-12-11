<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, type RouteRecordRaw } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useAppStore } from '@/stores/app'
import { useResponsive } from '@/composables/useResponsive'
import router from '@/router'

const route = useRoute()
const appStore = useAppStore()
const { isMobile } = useResponsive()
const { t } = useI18n()

const menuRoutes = computed<RouteRecordRaw[]>(() =>
  router.getRoutes().filter((item) => item.meta?.title && !item.meta?.hidden)
)

const activePath = computed(() => `/${route.path.split('/')[1] || ''}`)

const asideWidth = computed(() =>
  appStore.sidebarCollapsed ? 'var(--zt-sidebar-collapsed-w)' : 'var(--zt-sidebar-w)'
)

function handleSelect(): void {
  if (isMobile.value) appStore.closeDrawer()
}
</script>

<template>
  <el-aside v-if="!isMobile" class="app-sidebar" :width="asideWidth">
    <div class="sidebar-inner">
      <div v-if="!appStore.sidebarCollapsed" class="nav-label">{{ t('nav.workspace') }}</div>
      <el-menu
        router
        :default-active="activePath"
        :collapse="appStore.sidebarCollapsed"
        :collapse-transition="false"
        class="sidebar-menu"
      >
        <el-menu-item v-for="item in menuRoutes" :key="item.path" :index="item.path">
          <el-icon :size="18"><component :is="item.meta?.icon" /></el-icon>
          <template #title>{{ t(String(item.meta?.title ?? '')) }}</template>
        </el-menu-item>
      </el-menu>
    </div>
  </el-aside>

  <el-drawer
    v-model="appStore.drawerVisible"
    direction="ltr"
    size="260px"
    :with-header="false"
    class="mobile-drawer"
  >
    <div class="sidebar-inner sidebar-inner--drawer">
      <div class="nav-label">{{ t('nav.workspace') }}</div>
      <el-menu router :default-active="activePath" class="sidebar-menu" @select="handleSelect">
        <el-menu-item v-for="item in menuRoutes" :key="item.path" :index="item.path">
          <el-icon :size="18"><component :is="item.meta?.icon" /></el-icon>
          <template #title>{{ t(String(item.meta?.title ?? '')) }}</template>
        </el-menu-item>
      </el-menu>
    </div>
  </el-drawer>
</template>

<style scoped>
.app-sidebar {
  flex: none;
  background: var(--zt-surface);
  border-right: 1px solid var(--zt-border);
  overflow: hidden;
  transition: width var(--zt-enter) var(--zt-ease);
}

.sidebar-inner {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding-top: 24px;
}

.sidebar-inner--drawer {
  padding-top: 20px;
}

/* Section label: far from the section above, close to its items */
.nav-label {
  padding: 0 20px;
  margin-bottom: 8px;
  font-size: 11px;
  font-weight: 500;
  letter-spacing: 0.04em;
  color: var(--zt-muted);
  text-transform: none;
}

.sidebar-menu {
  border-right: none;
  flex: 1;
  --el-menu-bg-color: transparent;
  --el-menu-text-color: var(--zt-text-2);
  --el-menu-active-color: var(--zt-accent);
  --el-menu-hover-bg-color: var(--zt-raised);
  --el-menu-item-height: 40px;
  --el-menu-icon-width: 24px;
  --el-menu-base-level-padding: 20px;
}

.sidebar-menu :deep(.el-menu-item) {
  margin: 2px 12px;
  width: calc(100% - 24px);
  border-radius: 8px;
  font-size: 14px;
  font-weight: 400;
}

.sidebar-menu :deep(.el-menu-item.is-active) {
  background: var(--zt-accent-soft);
  color: var(--zt-accent);
  font-weight: 500;
}

.sidebar-menu :deep(.el-menu-item .el-icon) {
  color: var(--zt-muted);
}

.sidebar-menu :deep(.el-menu-item.is-active .el-icon) {
  color: var(--zt-accent);
}

.mobile-drawer :deep(.el-drawer__body) {
  padding: 0;
  background: var(--zt-surface);
}
</style>
