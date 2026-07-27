<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import type { Candidate } from '../types/index'
import { statusConfigs } from '../types/index'
import { fetchCandidateStatusHistory } from '@/features/CandidateList/services/candidateService'
import type { StatusHistoryEntry as ApiStatusHistoryEntry } from '@/features/CandidateList/services/candidateService'

const props = defineProps<{
  candidate: Candidate
}>()

interface TimelineEntry {
  status: string
  label: string
  date: string
  source: string
  isLatest: boolean
}

const history = ref<ApiStatusHistoryEntry[]>([])
const loading = ref(true)
const error = ref('')

// Map API status values to our internal status keys and labels
function mapStatusToLabel(apiStatus: string): { key: string; label: string } {
  const statusMap: Record<string, string> = {
    'Register': 'registered',
    'Registered': 'registered',
    'Exam Passed': 'exam_done',
    'Exam Done': 'exam_done',
    'Investigating': 'investigating',
    'Assessed': 'assessed',
    'Approved': 'approved',
    'Rejected': 'rejected',
    'On Hold': 'on_hold',
    'Pass Interest': 'pass_interest',
    'Fail Interest': 'fail_interest',
  }

  const key = statusMap[apiStatus] || 'registered'
  const config = statusConfigs[key as keyof typeof statusConfigs]
  return {
    key,
    label: config?.label ?? apiStatus,
  }
}

const timeline = computed<TimelineEntry[]>(() => {
  // Return in reverse chronological order (newest first)
  return [...history.value].reverse().map((entry, index) => {
    const { label } = mapStatusToLabel(entry.status)
    return {
      status: entry.status,
      label,
      date: formatDate(entry.changed_at),
      source: entry.changed_by,
      isLatest: index === 0,
    }
  })
})

function formatDate(isoString: string): string {
  const date = new Date(isoString)
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

async function loadHistory() {
  if (!props.candidate?.id) return
  loading.value = true
  error.value = ''
  history.value = [] // Clear stale data immediately
  try {
    history.value = await fetchCandidateStatusHistory(Number(props.candidate.id))
  } catch (e) {
    console.error('Failed to load status history:', e)
    error.value = 'Failed to load status history.'
  } finally {
    loading.value = false
  }
}

onMounted(loadHistory)

watch(() => props.candidate?.id, () => {
  if (props.candidate?.id) {
    loadHistory()
  }
})
</script>

<template>
  <div class="status-history-tab">
    <h3 class="mb-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
      Status History (Immutable Audit)
    </h3>

    <!-- Loading State -->
    <div v-if="loading" class="flex items-center justify-center py-8">
      <svg class="h-5 w-5 animate-spin text-slate-400" fill="none" viewBox="0 0 24 24">
        <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
        <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
      </svg>
    </div>

    <!-- Error State -->
    <div v-else-if="error" class="py-8 text-center">
      <p class="text-sm text-red-500">{{ error }}</p>
    </div>

    <!-- Empty State -->
    <div v-else-if="timeline.length === 0" class="py-8 text-center">
      <svg class="mx-auto mb-2 h-10 w-10 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
      <p class="text-sm text-slate-400">No status history available.</p>
      <p class="mt-1 text-xs text-slate-300">Status changes will appear here as they occur.</p>
    </div>

    <!-- Timeline -->
    <div v-else class="relative">
      <!-- Timeline vertical line -->
      <div class="absolute left-1 top-2 bottom-2 w-px bg-slate-200"></div>

      <!-- Timeline items -->
      <div class="space-y-4">
        <div
          v-for="(entry, index) in timeline"
          :key="index"
          class="group relative flex items-start gap-4 pl-4"
        >
          <!-- Timeline dot -->
          <div
            :class="[
              'relative z-10 mt-1.5 h-2.5 w-2.5 rounded-full ring-2 ring-white transition-all',
              entry.isLatest
                ? 'bg-blue-500 ring-blue-100 shadow-sm shadow-blue-200'
                : 'bg-slate-300',
            ]"
          ></div>

          <!-- Content -->
          <div class="flex-1 pb-1">
            <div class="flex items-center gap-2">
              <span
                :class="[
                  'font-semibold',
                  entry.isLatest ? 'text-slate-900' : 'text-slate-700',
                ]"
              >
                {{ entry.label }}
              </span>
              <span class="text-sm text-slate-400">·</span>
              <span class="text-sm text-slate-500">{{ entry.date }}</span>
              <span class="text-sm text-slate-400">·</span>
              <span class="text-sm text-slate-400">{{ entry.source }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.status-history-tab {
  padding: 4px 0;
}
</style>
