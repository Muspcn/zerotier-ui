import { defineStore } from 'pinia'
import { ref } from 'vue'
import * as adminApi from '@/api/admin'
import type { AdminUser } from '@/types'

/** 登录会话状态，对应 ztncui 的 req.session.user。 */
export const useAuthStore = defineStore('auth', () => {
  const user = ref<AdminUser | null>(null)
  const ready = ref(false)
  const loading = ref(false)

  /** 初始化时拉取会话，路由守卫会等待 ready。 */
  async function fetchSession(): Promise<AdminUser | null> {
    try {
      const result = await adminApi.getSession()
      user.value = result.user
    } catch {
      user.value = null
    } finally {
      ready.value = true
    }
    return user.value
  }

  /** 登录；返回用户对象，调用方根据 pass_set 决定是否跳转改密页。 */
  async function login(username: string, password: string): Promise<AdminUser> {
    loading.value = true
    try {
      const result = await adminApi.login(username, password)
      if (!result.user) throw new Error('登录失败')
      user.value = result.user
      return result.user
    } finally {
      loading.value = false
    }
  }

  /** 退出登录。 */
  async function logout(): Promise<void> {
    await adminApi.logout()
    user.value = null
  }

  return { user, ready, loading, fetchSession, login, logout }
})
