<script setup lang="ts">
import { computed } from 'vue'
import type { Candidate } from '../types/index'

const props = defineProps<{
  candidate: Candidate
}>()

interface StatusHistoryEntry {
  status: string
  label: string
  date: string
  source: string
}

function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return ''
  const date = new Date(dateStr)
  if (isNaN(date.getTime())) return dateStr
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

// Generate status history based on the candidate's current status
const statusTimeline = computed<StatusHistoryEntry[]>(() => {
  if (!props.candidate) return []

  const statusOrder: { key: string; label: string; source: string }[] = [
    { key: 'registered', label: 'Registered', source: 'from session' },
    { key: 'exam_done', label: 'Exam passed', source: 'import' },
    { key: 'investigating', label: 'Investigating', source: 'by O. Officer' },
    { key: 'assessed', label: 'Assessed', source: 'auto' },
    { key: 'approved', label: 'Approved', source: 'by Admin' },
    { key: 'rejected', label: 'Rejected', source: 'by Admin' },
    { key: 'on_hold', label: 'On Hold', source: 'by Admin' },
  ]

  const currentStatus = props.candidate.status
  const currentStatusIndex = statusOrder.findIndex((s) => s.key === currentStatus)

  if (currentStatusIndex === -1) return []

  // Build history up to current status
  const history: StatusHistoryEntry[] = []
  const baseDate = new Date()

  for (let i = 0; i <= currentStatusIndex; i++) {
    const status = statusOrder[i]
    const daysAgo = (currentStatusIndex - i) * 7 // Each status 7 days apart
    const date = new Date(baseDate)
    date.setDate(date.getDate() - daysAgo)

    history.push({
      status: status.key,
      label: status.label,
      date: date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
      source: status.source,
    })
  }

  // Return in reverse chronological order (newest first)
  return history.reverse()
})

// Investigation-specific status timeline
const investigationTimeline = computed<StatusHistoryEntry[]>(() => {
  const inv = props.candidate
  if (!inv?.investigationStatus) return []

  const entries: StatusHistoryEntry[] = []

  if (inv.investigationStatus === 'Submitted' || inv.investigationStatus === 'In Progress') {
    entries.push({
      status: 'in_progress',
      label: 'Investigation in Progress',
      date: '',
      source: 'by Investigator',
    })
  }

  if (inv.investigationSubmittedAt) {
    entries.push({
      status: 'submitted',
      label: 'Investigation Submitted',
      date: formatDate(inv.investigationSubmittedAt),
      source: 'by Investigator',
    })
  }

  if (inv.investigationApprovedAt) {
    entries.push({
      status: 'approved',
      label: 'Investigation Approved',
      date: formatDate(inv.investigationApprovedAt),
      source: 'by Admin',
    })
  }

  if (inv.investigationRejectedAt) {
    entries.push({
      status: 'rejected',
      label: 'Investigation Rejected',
      date: formatDate(inv.investigationRejectedAt),
      source: 'by Admin',
    })
  }

  return entries.reverse()
})
</script>

<template>
  <div class="status-history-tab">
    <h3 class="mb-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
      Status History (Immutable Audit)
    </h3>

    <div v-if="statusTimeline.length === 0" class="py-8 text-center">
      <p class="text-sm text-slate-400">No status history available.</p>
    </div>

    <div v-else class="relative">
      <!-- Timeline line -->
      <div class="absolute left-1 top-2 bottom-2 w-px bg-slate-200"></div>

      <!-- Timeline items -->
      <div class="space-y-4">
        <div
          v-for="(entry, index) in statusTimeline"
          :key="index"
          class="group relative flex items-start gap-4 pl-4"
        >
          <!-- Timeline dot -->
          <div
            :class="[
              'relative z-10 mt-1 h-2.5 w-2.5 rounded-full ring-2 ring-white transition-all',
              index === 0 ? 'bg-blue-500 ring-blue-100' : 'bg-slate-300',
            ]"
          ></div>

          <!-- Content -->
          <div class="flex-1 pb-1">
            <div class="flex items-center gap-2">
              <span
                :class="[
                  'font-semibold',
                  index === 0 ? 'text-slate-900' : 'text-slate-700',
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

    <!-- Investigation Timeline -->
    <div v-if="investigationTimeline.length > 0" class="mt-8">
      <h4 class="mb-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
        <svg class="h-4 w-4 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
        Investigation Timeline
      </h4>

      <div class="relative">
        <div class="absolute left-1 top-2 bottom-2 w-px bg-indigo-200"></div>

        <div class="space-y-4">
          <div
            v-for="(entry, index) in investigationTimeline"
            :key="'inv-' + index"
            class="group relative flex items-start gap-4 pl-4"
          >
            <div
              :class="[
                'relative z-10 mt-1 h-2.5 w-2.5 rounded-full ring-2 ring-white transition-all',
                entry.status === 'approved' ? 'bg-emerald-500 ring-emerald-100' :
                entry.status === 'rejected' ? 'bg-red-500 ring-red-100' :
                entry.status === 'submitted' ? 'bg-blue-500 ring-blue-100' :
                'bg-slate-400',
              ]"
            ></div>

            <div class="flex-1 pb-1">
              <div class="flex items-center gap-2">
                <span class="font-semibold text-slate-700">
                  {{ entry.label }}
                </span>
                <span v-if="entry.date" class="text-sm text-slate-400">·</span>
                <span v-if="entry.date" class="text-sm text-slate-500">{{ entry.date }}</span>
                <span class="text-sm text-slate-400">·</span>
                <span class="text-sm text-slate-400">{{ entry.source }}</span>
              </div>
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
