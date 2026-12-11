import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { AppLocale } from '@/locales'

export const useAppStore = defineStore('app', () => {
  const sidebarCollapsed = ref(false)
  const drawerVisible = ref(false)
  const loading = ref(false)
  const locale = ref<AppLocale>((localStorage.getItem('zt-locale') as AppLocale) || 'zh-CN')

  function toggleSidebar(): void {
    sidebarCollapsed.value = !sidebarCollapsed.value
  }

  function openDrawer(): void {
    drawerVisible.value = true
  }

  function closeDrawer(): void {
    drawerVisible.value = false
  }

  function setLoading(value: boolean): void {
    loading.value = value
  }

  function setLocale(value: AppLocale): void {
    locale.value = value
  }

  return {
    sidebarCollapsed,
    drawerVisible,
    loading,
    locale,
    toggleSidebar,
    openDrawer,
    closeDrawer,
    setLoading,
    setLocale
  }
})
