<script setup lang="ts">
import { computed } from 'vue'
import type { Candidate } from '../types/index'

const props = defineProps<{
  candidate: Candidate
}>()

const fields = computed(() => {
  const c = props.candidate
  // Data auto-populates from home investigation — no editing needed
  return [
    { label: 'EDUCATION LEVEL', value: c.educationLevel || c.investigationEducationLevel },
    { label: 'SCHOOL NAME', value: c.schoolName || c.investigationSchoolName },
    { label: 'MAJOR', value: c.major || c.investigationMajor },
    { label: 'GRADUATION YEAR', value: c.graduationYear || c.investigationGraduationYear },
    { label: 'RANKING', value: c.investigationRanking },
  ].filter(f => f.value)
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
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M12 14l9-5-9-5-9 5 9 5z" />
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
      </svg>
      <p class="text-sm font-medium text-slate-500">No education data available</p>
      <p class="mt-1 text-xs text-slate-400">Education data will appear here once the home investigation is completed.</p>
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
