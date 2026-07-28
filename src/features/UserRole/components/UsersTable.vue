<script setup lang="ts">
import type { User, UserStatus } from '../types/user'

defineProps<{
  users: User[]
}>()

const STATUS_CLASS: Record<UserStatus, string> = {
  Active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Invited: 'bg-amber-50 text-amber-700 border-amber-200',
  Deactivated: 'bg-red-50 text-red-700 border-red-200',
}
</script>

<template>
  <div class="overflow-hidden rounded-lg border border-slate-200 bg-white">
    <table class="w-full border-collapse">
      <thead>
        <tr>
          <th class="border-b border-slate-200 px-5 py-3 text-left font-mono text-[11px] font-semibold tracking-wide text-slate-400">Name</th>
          <th class="border-b border-slate-200 px-5 py-3 text-left font-mono text-[11px] font-semibold tracking-wide text-slate-400">Email</th>
          <th class="border-b border-slate-200 px-5 py-3 text-left font-mono text-[11px] font-semibold tracking-wide text-slate-400">Role</th>
          <th class="border-b border-slate-200 px-5 py-3 text-left font-mono text-[11px] font-semibold tracking-wide text-slate-400">Status</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="user in users" :key="user.id" class="transition hover:bg-slate-50">
          <td class="border-b border-slate-100 px-5 py-3.5 text-sm font-semibold text-slate-900">{{ user.name }}</td>
          <td class="border-b border-slate-100 px-5 py-3.5 font-mono text-[13px] text-slate-400">{{ user.email }}</td>
          <td class="border-b border-slate-100 px-5 py-3.5">
            <span class="inline-block rounded border border-slate-200 bg-slate-100 px-2.5 py-0.5 font-mono text-xs text-slate-600">
              {{ user.role }}
            </span>
          </td>
          <td class="border-b border-slate-100 px-5 py-3.5">
            <span
              class="inline-block rounded border px-2.5 py-0.5 font-mono text-xs leading-relaxed"
              :class="STATUS_CLASS[user.status]"
            >
              {{ user.status }}
            </span>
          </td>
        </tr>

        <tr v-if="users.length === 0">
          <td colspan="4" class="px-5 py-7 text-center text-slate-400">
            No users match your search.
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
