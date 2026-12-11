<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { setLocale, type AppLocale } from '@/locales'
import { useAppStore } from '@/stores/app'
import { useAuthStore } from '@/stores/auth'
import { useResponsive } from '@/composables/useResponsive'

const router = useRouter()
const appStore = useAppStore()
const auth = useAuthStore()
const { isMobile } = useResponsive()
const { locale, t } = useI18n()

function toggleMenu(): void {
  if (isMobile.value) {
    appStore.openDrawer()
  } else {
    appStore.toggleSidebar()
  }
}

function handleLocale(command: AppLocale): void {
  setLocale(command)
  appStore.setLocale(command)
}

async function handleUserCommand(command: 'password' | 'logout'): Promise<void> {
  if (command === 'password' && auth.user) {
    await router.push({ name: 'user-password', params: { name: auth.user.name } })
  } else if (command === 'logout') {
    await auth.logout()
    await router.push({ name: 'login' })
  }
}
</script>

<template>
  <el-header class="app-header" :height="isMobile ? 'var(--zt-header-h-mobile)' : 'var(--zt-header-h)'">
    <div class="header-left">
      <el-button text class="menu-button" aria-label="切换菜单" @click="toggleMenu">
        <el-icon :size="18"><component :is="isMobile ? 'Menu' : 'Fold'" /></el-icon>
      </el-button>
      <div class="brand">
        <span class="brand__mark" aria-hidden="true">
          <span class="brand__node" />
          <span class="brand__link" />
          <span class="brand__node" />
        </span>
        <span class="brand__name">ZeroTier UI</span>
      </div>
    </div>
    <div class="header-right">
      <el-dropdown @command="handleLocale">
        <button class="header-action" type="button">
          <el-icon :size="16"><Translate /></el-icon>
          <span>{{ locale === 'zh-CN' ? '中文' : 'EN' }}</span>
        </button>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item command="zh-CN">简体中文</el-dropdown-item>
            <el-dropdown-item command="en">English</el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
      <span class="header-divider" aria-hidden="true" />
      <el-dropdown @command="handleUserCommand">
        <button class="header-action header-action--user" type="button">
          <span class="avatar">{{ (auth.user?.name || '?').slice(0, 1).toUpperCase() }}</span>
          <span>{{ auth.user?.name }}</span>
          <el-icon :size="12" class="chev"><ArrowDown /></el-icon>
        </button>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item command="password">{{ t('users.changeMyPassword') }}</el-dropdown-item>
            <el-dropdown-item command="logout" divided>{{ t('login.logout') }}</el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </div>
  </el-header>
</template>

<style scoped>
.app-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  height: var(--zt-header-h);
  padding: 0 24px;
  background: var(--zt-surface);
  border-bottom: 1px solid var(--zt-border);
  position: relative;
  z-index: 10;
}

.header-left,
.header-right {
  display: flex;
  align-items: center;
}

.header-left {
  gap: 12px;
  min-width: 0;
}

.header-right {
  gap: 12px;
}

.menu-button {
  padding: 8px;
  margin-left: -8px;
  color: var(--zt-text-2);
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

/* Flat mark: two nodes linked — the product's own idea, no gradient tile */
.brand__mark {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  width: 22px;
  height: 22px;
  flex: none;
}
.brand__node {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  border: 2px solid var(--zt-accent);
}
.brand__node:last-child {
  background: var(--zt-accent);
}
.brand__link {
  width: 6px;
  height: 2px;
  background: var(--zt-accent);
  opacity: 0.6;
}

.brand__name {
  font-size: 16px;
  font-weight: 600;
  letter-spacing: -0.01em;
  color: var(--zt-text);
  white-space: nowrap;
}

.header-action {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 36px;
  padding: 0 10px;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: var(--zt-text-2);
  font-family: inherit;
  font-size: 13px;
  font-weight: 400;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color var(--zt-fast) var(--zt-ease),
    color var(--zt-fast) var(--zt-ease);
}
.header-action:hover {
  background: var(--zt-raised);
  color: var(--zt-text);
}
.header-action--user {
  color: var(--zt-text);
  font-weight: 500;
  padding-right: 8px;
}

.avatar {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 6px;
  background: var(--zt-accent-soft);
  color: var(--zt-accent);
  font-size: 12px;
  font-weight: 600;
}

.chev {
  color: var(--zt-muted);
}

.header-divider {
  width: 1px;
  height: 20px;
  background: var(--zt-border-strong);
}

@media (max-width: 768px) {
  .app-header {
    padding: 0 16px;
  }
  .header-right {
    gap: 4px;
  }
  .header-divider {
    display: none;
  }
}
</style>
