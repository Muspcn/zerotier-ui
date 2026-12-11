<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { ElMessage } from 'element-plus'
import * as adminApi from '@/api/admin'
import { useAuthStore } from '@/stores/auth'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

const name = computed(() => String(route.params.name ?? ''))
const form = reactive({ password: '', password2: '', pass_set: false })
const saving = ref(false)

async function submit(): Promise<void> {
  saving.value = true
  try {
    await adminApi.updateUserPassword(name.value, {
      password: form.password,
      password2: form.password2,
      pass_set: form.pass_set
    })
    form.password = ''
    form.password2 = ''

    const isSelf = auth.user?.name === name.value
    if (isSelf) await auth.fetchSession()

    ElMessage.success(t('common.saved'))
    if (isSelf && form.pass_set) {
      await router.push({ name: 'dashboard' })
    }
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div>
    <div class="page-header">
      <h1 class="page-title">{{ t('password.title') }}</h1>
    </div>
    <div class="page-card form-panel">
      <div class="panel-head">
        <span class="panel-head__title">{{ t('users.name') }}</span>
        <span class="meta">{{ name }}</span>
      </div>
      <div class="panel-body">
        <el-form :model="form" label-width="140px" label-position="right">
          <el-form-item :label="t('password.new')">
            <el-input v-model="form.password" type="password" show-password autocomplete="new-password" />
          </el-form-item>
          <el-form-item :label="t('password.confirm')">
            <el-input v-model="form.password2" type="password" show-password autocomplete="new-password" />
          </el-form-item>
          <el-form-item :label="t('users.forceChange')">
            <el-switch v-model="form.pass_set" />
          </el-form-item>
          <div class="stat-label hint">{{ t('password.minLength') }}</div>
          <el-form-item>
            <div class="form-actions">
              <el-button type="primary" :loading="saving" @click="submit">{{ t('password.submit') }}</el-button>
              <el-button @click="router.back()">{{ t('common.cancel') }}</el-button>
            </div>
          </el-form-item>
        </el-form>
      </div>
    </div>
  </div>
</template>

<style scoped>
.form-panel {
  max-width: 640px;
}
.hint {
  margin: 0 0 8px 140px;
}
.form-actions {
  display: flex;
  gap: 12px;
}
@media (max-width: 768px) {
  .hint {
    margin-left: 0;
  }
}
</style>
