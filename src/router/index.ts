import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import i18n from '@/locales'
import { useAuthStore } from '@/stores/auth'

const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'login',
    component: () => import('@/views/Login.vue'),
    meta: { title: 'nav.login', public: true, hidden: true }
  },
  {
    path: '/',
    name: 'dashboard',
    component: () => import('@/views/Dashboard.vue'),
    meta: { title: 'nav.dashboard', icon: 'DataLine' }
  },
  {
    path: '/networks',
    name: 'networks',
    component: () => import('@/views/Networks.vue'),
    meta: { title: 'nav.networks', icon: 'Connection' }
  },
  {
    path: '/networks/:nwid',
    name: 'network-detail',
    component: () => import('@/views/NetworkDetail.vue'),
    meta: { title: 'nav.networkDetail', hidden: true }
  },
  {
    path: '/moons',
    name: 'moons',
    component: () => import('@/views/Moons.vue'),
    meta: { title: 'nav.moons', icon: 'Moon' }
  },
  {
    path: '/downloads',
    name: 'downloads',
    component: () => import('@/views/Downloads.vue'),
    meta: { title: 'nav.downloads', icon: 'Download' }
  },
  {
    path: '/monitor',
    name: 'monitor',
    component: () => import('@/views/Monitor.vue'),
    meta: { title: 'nav.monitor', icon: 'Monitor' }
  },
  {
    path: '/users',
    name: 'users',
    component: () => import('@/views/Users.vue'),
    meta: { title: 'nav.users', icon: 'User' }
  },
  {
    path: '/users/:name/password',
    name: 'user-password',
    component: () => import('@/views/UserPassword.vue'),
    meta: { title: 'nav.changePassword', hidden: true }
  },
  {
    path: '/settings',
    name: 'settings',
    component: () => import('@/views/Settings.vue'),
    meta: { title: 'nav.settings', icon: 'Setting' }
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

/** 会话守卫：未登录跳转 /login；强制改密时只能访问改密页。 */
router.beforeEach(async (to) => {
  const auth = useAuthStore()
  if (!auth.ready) await auth.fetchSession()

  if (to.meta.public) {
    if (auth.user && to.name === 'login') return { name: 'dashboard' }
    return true
  }

  if (!auth.user) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }

  if (auth.user.pass_set && to.name !== 'user-password') {
    return { name: 'user-password', params: { name: auth.user.name } }
  }

  return true
})

router.afterEach((to) => {
  const key = to.meta.title as string | undefined
  const title = key ? String(i18n.global.t(key)) : 'ZeroTier'
  document.title = `${title} · ZeroTier UI`
})

export default router
