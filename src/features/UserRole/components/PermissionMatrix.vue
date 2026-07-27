<script setup lang="ts">
import { ROLE_COLUMNS } from '../types/permission'
import type { PermissionMatrix } from '../types/permission'

defineProps<{
  matrix: PermissionMatrix | null
}>()
</script>

<template>
  <aside class="h-fit rounded-lg border border-slate-200 bg-white px-4 py-3">
    <h2 class="m-0 mb-2 font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
      Permission matrix
    </h2>

    <div v-if="matrix" class="max-h-[300px] overflow-y-auto">
      <table class="w-full border-collapse">
      <thead>
        <tr>
          <th class="pb-2 text-left font-mono text-[9px] font-semibold tracking-wider text-slate-400">Capability</th>
          <th
            v-for="col in ROLE_COLUMNS"
            :key="col.key"
            class="w-10 pb-2 text-center font-mono text-[9px] font-semibold tracking-wider text-slate-400"
          >
            {{ col.label }}
          </th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in matrix.rows" :key="row.capability" class="border-t border-slate-100">
          <td class="py-1.5 text-[12px] font-medium text-slate-900">{{ row.capability }}</td>
          <td v-for="col in ROLE_COLUMNS" :key="col.key" class="py-1.5 text-center">
            <span v-if="row.access[col.key]" class="text-slate-900" aria-label="Allowed">●</span>
            <span v-else class="text-slate-400" aria-label="Not allowed">—</span>
          </td>
        </tr>
      </tbody>
    </table>
    </div>
  </aside>
</template>
