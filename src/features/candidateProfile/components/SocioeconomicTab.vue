<script setup lang="ts">
import { computed } from 'vue'
import type { Candidate } from '../types/index'

const props = defineProps<{
  candidate: Candidate
}>()

interface FieldGroup {
  label: string
  value: string | number | undefined | null
}

const fields = computed<FieldGroup[]>(() => {
  const c = props.candidate
  return [
    { label: 'FAMILY SIZE', value: c.investigationFamilySize ?? c.familySize },
    { label: 'MONTHLY INCOME', value: c.investigationMonthlyIncome != null ? `$${c.investigationMonthlyIncome}` : c.monthlyIncome },
    { label: 'OCCUPATION', value: c.investigationOccupation || c.occupation },
    { label: 'HOUSING TYPE', value: c.investigationHousingType || c.housingType },
    { label: 'DISABILITY', value: c.investigationDisability && c.investigationDisability !== 'None' ? 'Yes' : c.hasDisability ? 'Yes' : 'No' },
    { label: 'DISABILITY TYPE', value: c.investigationDisability && c.investigationDisability !== 'None' ? c.investigationDisability : c.disabilityType },
  ].filter(f => f.value != null && f.value !== '')
})
</script>

<template>
  <div class="space-y-5">
    <!-- Empty state -->
    <div
      v-if="!fields.length"
      class="flex flex-col items-center justify-center py-12"
    >
      <svg class="mb-3 h-12 w-12 text-slate-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
      <p class="text-sm font-medium text-slate-500">No socioeconomic data available</p>
      <p class="mt-1 text-xs text-slate-400">Socioeconomic data will appear here once the home investigation is completed.</p>
    </div>

    <!-- Read-only display grid -->
    <div v-else class="grid grid-cols-1 gap-5 md:grid-cols-2">
      <div
        v-for="field in fields"
        :key="field.label"
        class="rounded-lg border border-slate-100 bg-slate-50/50 px-4 py-3"
      >
        <span class="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          {{ field.label }}
        </span>
        <span class="block text-sm font-medium text-slate-800">{{ field.value }}</span>
      </div>
    </div>
  </div>
</template>
