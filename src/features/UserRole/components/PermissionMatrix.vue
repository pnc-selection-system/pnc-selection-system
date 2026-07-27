<script setup lang="ts">
import { ref } from 'vue'
import { useUsersRolesStore } from '../stores/useUsersRolesStore'
import { ROLE_COLUMNS } from '../types/permission'
import type { PermissionMatrix, RoleColumn } from '../types/permission'

const props = defineProps<{
  matrix: PermissionMatrix | null
}>()

const store = useUsersRolesStore()
const toggling = ref<Record<string, boolean>>({})

async function handleToggle(permissionName: string, roleKey: RoleColumn, currentValue: boolean) {
  const key = `${permissionName}:${roleKey}`
  if (toggling.value[key]) return // already in progress

  toggling.value[key] = true
  try {
    await store.togglePermission(permissionName, roleKey, !currentValue)
  } catch {
    // error is surfaced via store.error
  } finally {
    toggling.value[key] = false
  }
}

function isToggling(permissionName: string, roleKey: RoleColumn): boolean {
  return !!toggling.value[`${permissionName}:${roleKey}`]
}
</script>

<template>
  <aside class="h-fit rounded-lg border border-slate-200 bg-white px-4 py-3">
    <h2 class="m-0 mb-2 font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
      Permission matrix
    </h2>

    <div v-if="matrix" class="max-h-[350px] overflow-y-auto">
      <table class="w-full border-collapse">
        <thead>
          <tr>
            <th class="pb-2 pr-2 text-left font-mono text-[9px] font-semibold tracking-wider text-slate-400">
              Capability
            </th>
            <th
              v-for="col in ROLE_COLUMNS"
              :key="col.key"
              class="w-10 pb-2 text-center font-mono text-[9px] font-semibold tracking-wider text-slate-400"
            >
              {{ col.key }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="row in matrix.rows"
            :key="row.name"
            class="border-t border-slate-100 transition-colors hover:bg-slate-50"
          >
            <td class="py-1.5 pr-2 text-[12px] font-medium text-slate-900">
              {{ row.capability }}
            </td>
            <td
              v-for="col in ROLE_COLUMNS"
              :key="col.key"
              class="py-1.5 text-center"
            >
              <button
                type="button"
                :disabled="isToggling(row.name, col.key)"
                :title="row.access[col.key] ? 'Click to revoke' : 'Click to grant'"
                class="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded transition-all duration-150
                  hover:scale-110 active:scale-95
                  disabled:cursor-not-allowed disabled:opacity-40"
                :class="[
                  row.access[col.key]
                    ? 'text-emerald-600 hover:bg-emerald-50 hover:text-red-500'
                    : 'text-slate-300 hover:bg-slate-100 hover:text-emerald-500',
                ]"
                @click="handleToggle(row.name, col.key, row.access[col.key])"
              >
                <!-- Checkbox icon -->
                <svg
                  v-if="isToggling(row.name, col.key)"
                  class="h-4 w-4 animate-spin text-slate-400"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    class="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    stroke-width="4"
                  />
                  <path
                    class="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                  />
                </svg>
                <svg
                  v-else
                  class="h-4 w-4"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                >
                  <rect
                    v-if="!row.access[col.key]"
                    x="3"
                    y="3"
                    width="14"
                    height="14"
                    rx="3"
                    fill="currentColor"
                    opacity="0.2"
                  />
                  <path
                    v-else
                    fill-rule="evenodd"
                    clip-rule="evenodd"
                    d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                  />
                </svg>
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Empty state -->
    <p v-else class="py-8 text-center text-xs text-slate-400">
      No permissions configured yet. Run <code class="rounded bg-slate-100 px-1 py-0.5 font-mono">php artisan db:seed</code>.
    </p>
  </aside>
</template>
