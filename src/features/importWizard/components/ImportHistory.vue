<script setup lang="ts">
import { ref, onMounted } from 'vue'
import BaseButton from '@/components/base/BaseButton.vue'
import { fetchImportHistory } from '../service/service'
import type { ImportHistoryEntry } from '../types/mapping'

const props = defineProps<{
  subjectId: number | null
  campaignId: number | null
}>()

const emit = defineEmits<{
  startNewImport: []
}>()

const history = ref<ImportHistoryEntry[]>([])
const loading = ref(false)
const loaded = ref(false)

async function loadHistory() {
  if (!props.subjectId || !props.campaignId) return
  loading.value = true
  try {
    history.value = await fetchImportHistory(props.subjectId, props.campaignId)
  } finally {
    loading.value = false
    loaded.value = true
  }
}

onMounted(() => {
  loadHistory()
})

function formatDate(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}
</script>

<template>
  <div class="rounded border border-slate-200 bg-white">
    <div class="flex items-center justify-between border-b border-slate-100 px-5 py-4">
      <div>
        <p class="font-mono text-[11px] font-medium uppercase tracking-wider text-slate-400">
          Import history
        </p>
        <p class="mt-0.5 text-xs text-slate-500">
          Past exam result imports for this subject
        </p>
      </div>
      <BaseButton variant="secondary" size="sm" @click="emit('startNewImport')">
        + New import
      </BaseButton>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="flex items-center justify-center gap-2 px-5 py-8 text-sm text-slate-400">
      <div class="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-blue-500" />
      Loading history…
    </div>

    <!-- Empty state -->
    <div v-else-if="loaded && history.length === 0" class="px-5 py-8 text-center text-sm text-slate-400">
      <svg class="mx-auto mb-2 h-10 w-10 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
      </svg>
      <p>No imports yet for this subject.</p>
      <p class="mt-1 text-xs">Upload a ZipGrade file to import exam results.</p>
    </div>

    <!-- History table -->
    <div v-else-if="history.length > 0" class="overflow-x-auto">
      <table class="w-full text-sm">
        <thead>
          <tr class="border-b border-slate-100 bg-slate-50">
            <th class="px-5 py-2.5 text-left font-mono text-[11px] font-medium uppercase tracking-wider text-slate-400">Date</th>
            <th class="px-5 py-2.5 text-left font-mono text-[11px] font-medium uppercase tracking-wider text-slate-400">File</th>
            <th class="px-5 py-2.5 text-left font-mono text-[11px] font-medium uppercase tracking-wider text-slate-400">Rows</th>
            <th class="px-5 py-2.5 text-left font-mono text-[11px] font-medium uppercase tracking-wider text-slate-400">Imported</th>
            <th class="px-5 py-2.5 text-left font-mono text-[11px] font-medium uppercase tracking-wider text-slate-400">Errors</th>
            <th class="px-5 py-2.5 text-left font-mono text-[11px] font-medium uppercase tracking-wider text-slate-400">Status</th>
            <th class="px-5 py-2.5 text-left font-mono text-[11px] font-medium uppercase tracking-wider text-slate-400">By</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="entry in history"
            :key="entry.id"
            class="border-b border-slate-50 last:border-0 hover:bg-slate-50/50"
          >
            <td class="whitespace-nowrap px-5 py-3 font-mono text-xs text-slate-600">
              {{ formatDate(entry.created_at) }}
            </td>
            <td class="whitespace-nowrap px-5 py-3 text-slate-700">
              #{{ entry.import_file_id }}
            </td>
            <td class="px-5 py-3 text-slate-700">{{ entry.total_rows }}</td>
            <td class="px-5 py-3">
              <span class="font-medium text-green-600">{{ entry.imported_rows }}</span>
            </td>
            <td class="px-5 py-3">
              <span
                v-if="entry.errored_rows > 0"
                class="font-medium text-red-600"
              >{{ entry.errored_rows }}</span>
              <span v-else class="text-slate-400">—</span>
            </td>
            <td class="px-5 py-3">
              <span
                class="inline-block rounded-full px-2.5 py-0.5 text-xs font-medium"
                :class="entry.status === 'imported'
                  ? 'bg-green-100 text-green-700'
                  : 'bg-red-100 text-red-700'"
              >
                {{ entry.status }}
              </span>
            </td>
            <td class="px-5 py-3 text-xs text-slate-500">{{ entry.imported_by }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
