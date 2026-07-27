<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { storeToRefs } from 'pinia'
import { useUsersRolesStore } from '../stores/useUsersRolesStore.ts'

import PageHeader from '../components/PageHeader.vue'
import UserSearchBar from '../components/UserSearchBar.vue'
import UsersTable from '../components/UsersTable.vue'
import AddUserModal from '../components/AddUserModal.vue'
import PermissionMatrix from '../components/PermissionMatrix.vue'
const store = useUsersRolesStore()
const { filteredUsers, matrix, query, submitting, error } = storeToRefs(store)

const showAddModal = ref(false)
const roleOptions = ['admin', 'manager', 'officer']

onMounted(() => {
  // Load users immediately so the table renders fast
  store.fetchUsersOnly()
  // Load permission matrix independently — users table is not blocked
  store.fetchMatrixOnly()
})

async function handleAddUser(payload: { name: string; email: string; role: string; password?: string }) {
  try {
    await store.addUser(payload)
    showAddModal.value = false
  } catch {
    // error surfaced via store.error; modal stays open so the user can retry
  }
}
</script>

<template>
  <div class="min-h-screen px-6 py-6">
    <div class="mx-auto max-w-[1200px] space-y-4">
      <PageHeader />

      <p
        v-if="error"
        class="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        role="alert"
      >
        {{ error }}
      </p>

      <UserSearchBar
        :model-value="query"
        @update:model-value="store.setQuery"
        @add-user="showAddModal = true"
      />

      <div class="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1fr_320px]">
        <UsersTable :users="filteredUsers" />
        <PermissionMatrix :matrix="matrix" />
      </div>
    </div>

    <AddUserModal
      :open="showAddModal"
      :submitting="submitting"
      :role-options="roleOptions"
      @close="showAddModal = false"
      @submit="handleAddUser"
    />
  </div>
</template>
