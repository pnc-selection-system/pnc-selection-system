<script setup lang="ts">
import { computed, ref } from 'vue'
import BaseButton from '@/components/base/BaseButton.vue'
import type { ColumnMapping, SystemField } from '../types/mapping'

const props = defineProps<{
  mappings: ColumnMapping[]
  systemFields: SystemField[]
}>()

const emit = defineEmits<{
  'update:mappings': [value: ColumnMapping[]]
  back: []
  runValidation: []
}>()

const questionColsOpen = ref(false)
const otherColsOpen = ref(false)

function isQuestionColumn(name: string): boolean {
  return /^(Stu|Key|Student)\d+$/i.test(name)
}

type IndexedMapping = { mapping: ColumnMapping; globalIndex: number }

const mappedColumns = computed<IndexedMapping[]>(() =>
  props.mappings
    .map((m, i) => ({ mapping: m, globalIndex: i }))
    .filter(({ mapping }) => mapping.mappedTo !== 'Ignore')
)

const questionColumns = computed<IndexedMapping[]>(() =>
  props.mappings
    .map((m, i) => ({ mapping: m, globalIndex: i }))
    .filter(({ mapping }) => isQuestionColumn(mapping.fileColumn))
)

const otherColumns = computed<IndexedMapping[]>(() =>
  props.mappings
    .map((m, i) => ({ mapping: m, globalIndex: i }))
    .filter(({ mapping }) => mapping.mappedTo === 'Ignore' && !isQuestionColumn(mapping.fileColumn))
)

function updateMapping(index: number, value: SystemField) {
  const next = props.mappings.map((m, i) => (i === index ? { ...m, mappedTo: value } : m))
  emit('update:mappings', next)
}</script>

<template>
  <div class="rounded border border-slate-200 bg-white">
    <div class="border-b border-slate-100 px-5 py-4">
      <p class="font-mono text-[11px] font-medium uppercase tracking-wider text-slate-400">
        Map file columns → system fields
      </p>
      <p class="mt-1 text-sm text-slate-500">
        {{ props.mappings.length }} columns detected —
        <span class="font-medium text-emerald-600">{{ mappedColumns.length }} auto-mapped</span>
      </p>
    </div>

    <!-- ====== MAPPED COLUMNS ====== -->
    <div v-if="mappedColumns.length > 0" class="border-b border-slate-100">
      <div class="flex items-center gap-2 bg-emerald-50/50 px-5 py-2.5">
        <svg class="h-4 w-4 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
        </svg>
        <span class="font-mono text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
          Mapped fields ({{ mappedColumns.length }})
        </span>
      </div>
      <table class="w-full text-sm">
        <thead>
          <tr class="border-b border-slate-100 bg-slate-50">
            <th class="px-5 py-2 text-left font-mono text-[11px] font-medium uppercase tracking-wider text-slate-400 w-[200px]">File column</th>
            <th class="px-5 py-2 text-left font-mono text-[11px] font-medium uppercase tracking-wider text-slate-400 w-[150px]">Sample</th>
            <th class="px-5 py-2 text-left font-mono text-[11px] font-medium uppercase tracking-wider text-slate-400">Maps to</th>
          </tr>
        </thead>
        <tbody>            <tr v-for="{ mapping, globalIndex } in mappedColumns" :key="mapping.fileColumn" class="border-b border-slate-50 last:border-0 hover:bg-emerald-50/30">
            <td class="px-5 py-2.5 font-medium text-slate-800">{{ mapping.fileColumn }}</td>
            <td class="px-5 py-2.5 text-slate-500">{{ mapping.sampleValue }}</td>
            <td class="px-5 py-2.5">
              <div class="relative max-w-[280px]">
                <select
                  class="w-full appearance-none rounded-md border px-3 py-1.5 pr-8 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100"
                  :class="mapping.mappedTo === 'Ignore' ? 'border-slate-200 text-slate-500' : 'border-emerald-200 bg-emerald-50/50 text-slate-700'"
                  :value="mapping.mappedTo"
                  @change="updateMapping(globalIndex, ($event.target as HTMLSelectElement).value as SystemField)"
                >
                  <option v-for="field in systemFields" :key="field" :value="field">{{ field }}</option>
                </select>
                <svg class="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" viewBox="0 0 20 20" fill="none">
                  <path d="M5 7.5 10 12.5 15 7.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- ====== QUESTION COLUMNS (collapsible) ====== -->
    <div v-if="questionColumns.length > 0" class="border-b border-slate-100">
      <button
        type="button"
        class="flex w-full items-center gap-2 px-5 py-2.5 text-left transition hover:bg-slate-50"
        @click="questionColsOpen = !questionColsOpen"
      >
        <svg
          class="h-4 w-4 text-slate-400 transition"
          :class="questionColsOpen ? 'rotate-90' : ''"
          fill="none" stroke="currentColor" viewBox="0 0 24 24"
        >
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
        </svg>
        <span class="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Question / Answer columns ({{ questionColumns.length }})
        </span>
        <span class="ml-auto text-xs text-slate-400">
          {{ questionColsOpen ? 'Collapse' : 'Expand' }}
        </span>
      </button>
      <div v-if="questionColsOpen" class="overflow-x-auto">
        <table class="w-full text-sm">
          <thead>
            <tr class="border-b border-slate-100 bg-slate-50">
              <th class="px-5 py-2 text-left font-mono text-[11px] font-medium uppercase tracking-wider text-slate-400 w-[200px]">File column</th>
              <th class="px-5 py-2 text-left font-mono text-[11px] font-medium uppercase tracking-wider text-slate-400 w-[150px]">Sample</th>
              <th class="px-5 py-2 text-left font-mono text-[11px] font-medium uppercase tracking-wider text-slate-400">Maps to</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="{ mapping, globalIndex } in questionColumns" :key="mapping.fileColumn" class="border-b border-slate-50 hover:bg-slate-50/50">
              <td class="px-5 py-2 font-mono text-xs text-slate-600">{{ mapping.fileColumn }}</td>
              <td class="px-5 py-2 text-xs text-slate-400">{{ mapping.sampleValue }}</td>
              <td class="px-5 py-2">
                <div class="relative max-w-[280px]">
                  <select
                    class="w-full appearance-none rounded-md border border-slate-200 px-3 py-1.5 pr-8 text-sm text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                    :value="mapping.mappedTo"
                    @change="updateMapping(globalIndex, ($event.target as HTMLSelectElement).value as SystemField)"
                  >
                    <option v-for="field in systemFields" :key="field" :value="field">{{ field }}</option>
                  </select>
                  <svg class="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" viewBox="0 0 20 20" fill="none">
                    <path d="M5 7.5 10 12.5 15 7.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
                  </svg>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div v-else class="flex flex-wrap gap-1.5 px-5 pb-3">
        <span
          v-for="col in questionColumns.slice(0, 10)"
          :key="col.fileColumn"
          class="inline-block rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] text-slate-500"
        >
          {{ col.fileColumn }}
        </span>
        <span v-if="questionColumns.length > 10" class="inline-block rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] text-slate-400">
          +{{ questionColumns.length - 10 }} more
        </span>
      </div>
    </div>

    <!-- ====== OTHER COLUMNS (collapsible) ====== -->
    <div v-if="otherColumns.length > 0" class="border-b border-slate-100">
      <button
        type="button"
        class="flex w-full items-center gap-2 px-5 py-2.5 text-left transition hover:bg-slate-50"
        @click="otherColsOpen = !otherColsOpen"
      >
        <svg
          class="h-4 w-4 text-slate-400 transition"
          :class="otherColsOpen ? 'rotate-90' : ''"
          fill="none" stroke="currentColor" viewBox="0 0 24 24"
        >
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
        </svg>
        <span class="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Other columns ({{ otherColumns.length }})
        </span>
        <span class="ml-auto text-xs text-slate-400">
          {{ otherColsOpen ? 'Collapse' : 'Expand' }}
        </span>
      </button>
      <div v-if="otherColsOpen" class="overflow-x-auto">
        <table class="w-full text-sm">
          <thead>
            <tr class="border-b border-slate-100 bg-slate-50">
              <th class="px-5 py-2 text-left font-mono text-[11px] font-medium uppercase tracking-wider text-slate-400 w-[200px]">File column</th>
              <th class="px-5 py-2 text-left font-mono text-[11px] font-medium uppercase tracking-wider text-slate-400 w-[150px]">Sample</th>
              <th class="px-5 py-2 text-left font-mono text-[11px] font-medium uppercase tracking-wider text-slate-400">Maps to</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="{ mapping, globalIndex } in otherColumns" :key="mapping.fileColumn" class="border-b border-slate-50 hover:bg-slate-50/50">
              <td class="px-5 py-2 text-sm text-slate-600">{{ mapping.fileColumn }}</td>
              <td class="px-5 py-2 text-sm text-slate-400">{{ mapping.sampleValue }}</td>
              <td class="px-5 py-2">
                <div class="relative max-w-[280px]">
                  <select
                    class="w-full appearance-none rounded-md border border-slate-200 px-3 py-1.5 pr-8 text-sm text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                    :value="mapping.mappedTo"
                    @change="updateMapping(globalIndex, ($event.target as HTMLSelectElement).value as SystemField)"
                  >
                    <option v-for="field in systemFields" :key="field" :value="field">{{ field }}</option>
                  </select>
                  <svg class="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" viewBox="0 0 20 20" fill="none">
                    <path d="M5 7.5 10 12.5 15 7.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
                  </svg>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- ====== SCORING RULES SUMMARY ====== -->
    <div class="border-b border-slate-100 px-5 py-3">
      <div class="flex flex-wrap items-center gap-2">
        <span class="font-mono text-[10px] font-medium uppercase tracking-wider text-slate-400">Required mappings:</span>
        <span class="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-700">
          Student ID
        </span>
        <span class="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
          Raw Score or Raw Correct
        </span>
      </div>
    </div>

    <!-- ====== ACTIONS ====== -->
    <div class="flex items-center justify-between px-5 py-4">
      <BaseButton variant="secondary" @click="emit('back')">
        ‹ Back
      </BaseButton>
      <BaseButton @click="emit('runValidation')">
        Run validation ›
      </BaseButton>
    </div>
  </div>
</template>
