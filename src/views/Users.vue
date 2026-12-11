<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { ElMessage, ElMessageBox } from 'element-plus'
import * as adminApi from '@/api/admin'
import { useAuthStore } from '@/stores/auth'
import { useResponsive } from '@/composables/useResponsive'
import type { AdminUser } from '@/types'

const { t } = useI18n()
const router = useRouter()
const auth = useAuthStore()
const { isMobile } = useResponsive()

const users = ref<AdminUser[]>([])
const loading = ref(false)
const dialogVisible = ref(false)
const form = reactive({ username: '', password: '', password2: '', pass_set: false })

async function load(): Promise<void> {
  loading.value = true
  try {
    users.value = await adminApi.listUsers()
  } finally {
    loading.value = false
  }
}

onMounted(load)

async function createUser(): Promise<void> {
  await adminApi.createUser({ ...form })
  dialogVisible.value = false
  Object.assign(form, { username: '', password: '', password2: '', pass_set: false })
  ElMessage.success(t('common.saved'))
  await load()
}

async function removeUser(name: string): Promise<void> {
  try {
    await ElMessageBox.confirm(t('users.confirmDelete', { name }), t('common.delete'), { type: 'warning' })
  } catch {
    return
  }
  await adminApi.deleteUser(name)
  ElMessage.success(t('common.saved'))
  await load()
}

function editPassword(name: string): void {
  void router.push({ name: 'user-password', params: { name } })
}

function changeMyPassword(): void {
  if (auth.user) editPassword(auth.user.name)
}
</script>

<template>
  <div>
    <div class="page-header">
      <div>
        <h1 class="page-title">{{ t('users.title') }}</h1>
        <p class="page-subtitle">{{ users.length }}</p>
      </div>
      <div style="display: flex; gap: 8px">
        <el-button @click="changeMyPassword">{{ t('users.changeMyPassword') }}</el-button>
        <el-button type="primary" @click="dialogVisible = true">{{ t('users.create') }}</el-button>
      </div>
    </div>

    <div v-if="!isMobile" class="page-card">
      <el-table :data="users" v-loading="loading" style="width: 100%">
        <el-table-column :label="t('users.name')" min-width="180">
          <template #default="{ row }">
            <span class="user-row">
              <span class="avatar">{{ (row.name || '?').slice(0, 1).toUpperCase() }}</span>
              <span>{{ row.name }}</span>
            </span>
          </template>
        </el-table-column>
        <el-table-column :label="t('users.forceChange')" width="160">
          <template #default="{ row }">
            <span class="status">
              <span class="dot" :class="row.pass_set ? 'dot--warn' : 'dot--off'" />
              <span>{{ row.pass_set ? t('common.yes') : t('common.no') }}</span>
            </span>
          </template>
        </el-table-column>
        <el-table-column :label="t('common.actions')" width="220" align="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="editPassword(row.name)">{{ t('users.setPassword') }}</el-button>
            <el-button link type="danger" :disabled="row.name === auth.user?.name" @click="removeUser(row.name)">
              {{ t('common.delete') }}
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <div v-else class="card-grid">
      <div v-for="user in users" :key="user.name" class="card">
        <div class="user-row">
          <span class="avatar">{{ (user.name || '?').slice(0, 1).toUpperCase() }}</span>
          <span class="row-title">{{ user.name }}</span>
        </div>
        <div class="kv-row" style="margin-top: 12px">
          <span class="kv-row__key">{{ t('users.forceChange') }}</span>
          <span class="kv-row__val">{{ user.pass_set ? t('common.yes') : t('common.no') }}</span>
        </div>
        <div style="display: flex; gap: 8px; margin-top: 16px">
          <el-button size="small" @click="editPassword(user.name)">{{ t('users.setPassword') }}</el-button>
          <el-button size="small" type="danger" plain :disabled="user.name === auth.user?.name" @click="removeUser(user.name)">
            {{ t('common.delete') }}
          </el-button>
        </div>
      </div>
    </div>

    <el-dialog v-model="dialogVisible" :title="t('users.create')" width="440px">
      <el-form :model="form" label-width="110px">
        <el-form-item :label="t('users.name')">
          <el-input v-model="form.username" />
        </el-form-item>
        <el-form-item :label="t('users.password')">
          <el-input v-model="form.password" type="password" show-password />
        </el-form-item>
        <el-form-item :label="t('users.confirmPassword')">
          <el-input v-model="form.password2" type="password" show-password />
        </el-form-item>
        <el-form-item :label="t('users.forceChange')">
          <el-switch v-model="form.pass_set" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">{{ t('common.cancel') }}</el-button>
        <el-button type="primary" @click="createUser">{{ t('common.confirm') }}</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.user-row {
  display: inline-flex;
  align-items: center;
  gap: 10px;
}
.user-row .avatar {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border-radius: 6px;
  background: var(--zt-raised);
  color: var(--zt-text-2);
  font-size: 12px;
  font-weight: 500;
}
.row-title {
  font-size: 14px;
  font-weight: 500;
  color: var(--zt-text);
}
</style>
