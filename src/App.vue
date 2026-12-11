<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import en from 'element-plus/es/locale/lang/en'
import { useAppStore } from '@/stores/app'
import { useResponsive } from '@/composables/useResponsive'
import AppHeader from '@/components/layout/AppHeader.vue'
import AppSidebar from '@/components/layout/AppSidebar.vue'

const route = useRoute()
const appStore = useAppStore()
const { isMobile } = useResponsive()

const isLoginPage = computed(() => route.name === 'login')
const elementLocale = computed(() => (appStore.locale === 'en' ? en : zhCn))
</script>

<template>
  <el-config-provider :locale="elementLocale">
    <router-view v-if="isLoginPage" />
    <div v-else class="app-shell">
      <AppHeader />
      <div class="app-body">
        <AppSidebar />
        <el-main class="app-main">
          <div class="main-inner">
            <router-view v-slot="{ Component }">
              <transition name="view" mode="out-in">
                <component :is="Component" />
              </transition>
            </router-view>
          </div>
        </el-main>
      </div>
    </div>
  </el-config-provider>
</template>

<style scoped>
.app-shell {
  min-height: 100vh;
}

.app-body {
  display: flex;
  min-height: calc(100vh - var(--zt-header-h));
  align-items: stretch;
}

.app-main {
  flex: 1 1 auto;
  min-width: 0;
  background: var(--zt-bg);
  padding: 0;
  overflow: auto;
}

.main-inner {
  width: 100%;
  max-width: var(--zt-content-max);
  margin: 0 auto;
  padding: 28px 32px 48px;
}

@media (max-width: 768px) {
  .app-body {
    min-height: calc(100vh - var(--zt-header-h-mobile));
  }
  .main-inner {
    padding: 20px 16px 40px;
  }
}
</style>
