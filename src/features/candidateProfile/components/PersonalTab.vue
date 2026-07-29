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
    { label: 'STUDENT ID', value: c.studentId || c.candidateCode },
    { label: 'FULL NAME', value: c.fullName },
    { label: 'GENDER', value: c.gender === 'M' ? 'Male' : c.gender === 'F' ? 'Female' : c.gender },
    { label: 'DATE OF BIRTH', value: c.dateOfBirth },
    { label: 'AGE', value: c.age },
    { label: 'PHONE', value: c.phone },
    { label: 'PROVINCE', value: c.province },
    { label: 'ADDRESS', value: c.address },
    { label: 'ORGANIZATION', value: c.organization },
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
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
      </svg>
      <p class="text-sm font-medium text-slate-500">No personal data available</p>
      <p class="mt-1 text-xs text-slate-400">Personal information will appear here once the candidate is registered.</p>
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
