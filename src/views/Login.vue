<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

const form = reactive({ username: 'admin', password: '' })
const error = ref('')

async function submit(): Promise<void> {
  error.value = ''
  try {
    const user = await auth.login(form.username, form.password)
    if (user.pass_set) {
      await router.push({ name: 'user-password', params: { name: user.name } })
      return
    }
    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/'
    await router.push(redirect)
  } catch (err: any) {
    error.value = err?.response?.data?.error || t('login.failed')
  }
}
</script>

<template>
  <div class="login-page">
    <div class="login-shell">
      <!-- Product world: a quiet, deliberate identity panel -->
      <aside class="identity">
        <div class="identity__top">
          <div class="brand">
            <span class="brand__mark" aria-hidden="true">
              <span class="brand__node" />
              <span class="brand__link" />
              <span class="brand__node" />
            </span>
            <span class="brand__name">ZeroTier UI</span>
          </div>
        </div>
        <div class="identity__body">
          <div class="identity__eyebrow">{{ t('login.eyebrow') }}</div>
          <h2 class="identity__title">{{ t('login.identityTitle') }}</h2>
          <p class="identity__desc">{{ t('login.identityDesc') }}</p>
          <div class="topology" aria-hidden="true">
            <span class="topology__node" />
            <span class="topology__line" />
            <span class="topology__hub" />
            <span class="topology__line" />
            <span class="topology__node" />
            <span class="topology__line topology__line--dash" />
            <span class="topology__node topology__node--dim" />
          </div>
        </div>
        <div class="identity__foot">
          <span class="dot dot--on" />
          <span>{{ t('login.controllerReady') }}</span>
        </div>
      </aside>

      <!-- Form on calm space -->
      <main class="form-side">
        <div class="form-wrap">
          <h1 class="login-title">{{ t('login.title') }}</h1>
          <p class="login-subtitle">{{ t('login.subtitle') }}</p>
          <el-form :model="form" label-position="top" @submit.prevent="submit">
            <el-form-item :label="t('login.username')">
              <el-input v-model="form.username" autocomplete="username" size="large" />
            </el-form-item>
            <el-form-item :label="t('login.password')">
              <el-input
                v-model="form.password"
                type="password"
                autocomplete="current-password"
                show-password
                size="large"
                @keyup.enter="submit"
              />
            </el-form-item>
            <el-alert v-if="error" :title="error" type="error" :closable="false" show-icon />
            <el-form-item>
              <el-button type="primary" size="large" class="submit" :loading="auth.loading" @click="submit">
                {{ t('login.submit') }}
              </el-button>
            </el-form-item>
          </el-form>
          <div class="login-hint">{{ t('login.hint') }}</div>
        </div>
      </main>
    </div>
  </div>
</template>

<style scoped>
.login-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 32px;
  background: var(--zt-bg);
}

.login-shell {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  width: 100%;
  max-width: 960px;
  min-height: 560px;
  background: var(--zt-surface);
  border: 1px solid var(--zt-border);
  border-radius: 16px;
  overflow: hidden;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.06);
}

.identity {
  display: flex;
  flex-direction: column;
  padding: 32px;
  background: #0e1c22;
  color: #e8eef0;
}

.identity__top {
  display: flex;
  align-items: center;
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
}
.brand__mark {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  width: 22px;
  height: 22px;
}
.brand__node {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  border: 2px solid #4cc4d4;
}
.brand__node:last-child {
  background: #4cc4d4;
}
.brand__link {
  width: 6px;
  height: 2px;
  background: #4cc4d4;
  opacity: 0.6;
}
.brand__name {
  font-size: 16px;
  font-weight: 600;
  letter-spacing: -0.01em;
}

.identity__body {
  margin: auto 0;
  max-width: 320px;
}
.identity__eyebrow {
  font-size: 12px;
  color: #6fb9c7;
  margin-bottom: 12px;
}
.identity__title {
  margin: 0;
  font-size: 28px;
  line-height: 1.2;
  font-weight: 500;
  letter-spacing: -0.02em;
}
.identity__desc {
  margin: 16px 0 0;
  font-size: 14px;
  line-height: 1.6;
  color: #9fb0b7;
}

/* One concrete visual from the product's world: a network topology */
.topology {
  display: flex;
  align-items: center;
  gap: 0;
  margin-top: 40px;
  height: 24px;
}
.topology__node {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  border: 2px solid #4cc4d4;
  flex: none;
}
.topology__node--dim {
  border-color: #4a6a73;
}
.topology__hub {
  width: 16px;
  height: 16px;
  border-radius: 4px;
  background: #4cc4d4;
  flex: none;
}
.topology__line {
  width: 32px;
  height: 1px;
  background: #4cc4d4;
  opacity: 0.5;
}
.topology__line--dash {
  background: repeating-linear-gradient(90deg, #4a6a73 0 4px, transparent 4px 8px);
}

.identity__foot {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: #8fa3aa;
}
.identity__foot .dot--on {
  background: #3ecf8e;
}

.form-side {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px;
}
.form-wrap {
  width: 100%;
  max-width: 340px;
}
.login-title {
  margin: 0;
  font-size: 24px;
  line-height: 1.25;
  font-weight: 500;
  letter-spacing: -0.01em;
  color: var(--zt-text);
}
.login-subtitle {
  margin: 8px 0 32px;
  color: var(--zt-muted);
  font-size: 13px;
}
.submit {
  width: 100%;
}
.login-hint {
  margin-top: 24px;
  padding-top: 20px;
  border-top: 1px solid var(--zt-border);
  color: var(--zt-muted);
  font-size: 12px;
  line-height: 1.5;
}

@media (max-width: 768px) {
  .login-page {
    padding: 0;
    align-items: stretch;
  }
  .login-shell {
    grid-template-columns: 1fr;
    max-width: none;
    min-height: 100vh;
    border: none;
    border-radius: 0;
    box-shadow: none;
  }
  .identity {
    padding: 24px;
    min-height: auto;
  }
  .identity__body {
    margin: 32px 0 24px;
  }
  .identity__title {
    font-size: 22px;
  }
  .topology {
    display: none;
  }
  .form-side {
    padding: 32px 24px;
  }
}
</style>
