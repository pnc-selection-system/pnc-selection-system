<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PageHeader from '../components/PageHeader.vue'
import { fetchPageMeta, fetchRounds, fetchTallyResults, updateCandidateStatus } from '../service/service'
import type { PageMeta } from '../types/candidate'
import type { TallyResult, TallyResponse, RoundInfo } from '../service/service'
import { formatDateShort } from '@/utils/date'
import { usePermission } from '@/composables/usePermission'

const route = useRoute()
const router = useRouter()
const { hasRole } = usePermission()

const loading = ref(true)
const errorMessage = ref('')
const meta = ref<PageMeta | null>(null)
const rounds = ref<RoundInfo[]>([])
const tallyData = ref<TallyResponse | null>(null)
const updatingId = ref<string | null>(null)
const successMsg = ref('')

const currentRound = computed(() => rounds.value.find((r) => String(r.id) === String(route.query.round_id ?? rounds.value[0]?.id ?? '')))

const isLocked = computed(() => tallyData.value?.round?.status === 'Closed' || !!tallyData.value?.round?.locked_at)
const canManage = computed(() => hasRole('ADM', 'MGR'))
const roundId = computed(() => {
  if (route.query.round_id) return String(route.query.round_id)
  if (rounds.value.length > 0) return String(rounds.value[0].id)
  return ''
})

// ── Dynamic auto-refresh ──────────────────────────────────────────────
const POLL_INTERVAL = 10000 // 10 seconds
const isLive = ref(false)
const lastUpdated = ref<Date | null>(null)
const pollCount = ref(0)
const isRefreshing = ref(false)
let pollTimer: ReturnType<typeof setInterval> | null = null

// Stop polling when round is locked — no more changes expected
watch(isLocked, (locked) => {
  if (locked) {
    stopPolling()
  }
})

async function silentRefresh() {
  // Prevent concurrent requests
  if (isRefreshing.value || isLocked.value) return
  isRefreshing.value = true
  try {
    const result = await fetchTallyResults(roundId.value)
    if (result) {
      // Preserve action button state for any candidate currently being updated
      const updating = updatingId.value
      tallyData.value = result
      updatingId.value = updating
      lastUpdated.value = new Date()
      pollCount.value++
      isLive.value = true
    }
  } catch {
    // Silently ignore polling errors — keep showing existing data
  } finally {
    isRefreshing.value = false
  }
}

function startPolling() {
  stopPolling()
  if (!isLocked.value && roundId.value) {
    pollTimer = setInterval(silentRefresh, POLL_INTERVAL)
  }
}

function stopPolling() {
  if (pollTimer) {
    clearInterval(pollTimer)
    pollTimer = null
  }
}

function refreshNow() {
  silentRefresh()
}

function formatStatus(status?: string): string {
  if (!status) return '—'
  switch (status) {
    case 'Selected': return 'Selected'
    case 'Not Selected': return 'Not Selected'
    case 'Waitlisted': return 'Waitlisted'
    default: return status
  }
}

function statusBadgeClass(status?: string): string {
  if (status === 'Selected') return 'bg-green-50 text-green-700 border-green-200'
  if (status === 'Waitlisted') return 'bg-amber-50 text-amber-700 border-amber-200'
  if (status === 'Not Selected') return 'bg-rose-50 text-rose-700 border-rose-200'
  return 'bg-slate-50 text-slate-400 border-slate-200'
}

function voteBadgeClass(vote?: string | null): string {
  if (vote === 'Approve') return 'bg-green-50 text-green-700 border border-green-200'
  if (vote === 'Reject') return 'bg-rose-50 text-rose-700 border border-rose-200'
  if (vote === 'Abstain') return 'bg-slate-100 text-slate-500 border border-slate-200'
  return 'bg-slate-50 text-slate-400 border border-slate-200'
}

async function loadData() {
  loading.value = true
  errorMessage.value = ''
  successMsg.value = ''

  const id = roundId.value
  if (!id) {
    loading.value = false
    return
  }

  try {
    meta.value = await fetchPageMeta(`Round ${id}`)
    tallyData.value = await fetchTallyResults(id)
  } catch (err: any) {
    const msg = err?.message || 'Failed to load results data'
    console.error('[Results] Failed to load:', msg)
    errorMessage.value = msg
  } finally {
    loading.value = false
  }
}

async function handleSelectStatus(candidateId: string, status: 'Selected' | 'Not Selected') {
  updatingId.value = candidateId
  errorMessage.value = ''
  successMsg.value = ''

  // Optimistic update: change button text and status badge immediately
  const prevStatus = tallyData.value?.candidates.find(c => c.candidate_id === candidateId)?.candidate_status
  if (tallyData.value) {
    const candidate = tallyData.value.candidates.find(c => c.candidate_id === candidateId)
    if (candidate) {
      candidate.candidate_status = status
    }
  }

  try {
    await updateCandidateStatus(candidateId, status, roundId.value)
    successMsg.value = `Candidate ${status === 'Selected' ? 'selected' : 'rejected'} successfully`
    setTimeout(() => { successMsg.value = '' }, 3000)
  } catch (err: any) {
    // Revert to previous status on error
    if (tallyData.value) {
      const candidate = tallyData.value.candidates.find(c => c.candidate_id === candidateId)
      if (candidate) {
        candidate.candidate_status = prevStatus
      }
    }
    errorMessage.value = err?.message || 'Failed to update status'
  } finally {
    updatingId.value = null
  }
}

function onRoundChange(newRoundId: string) {
  router.replace({ query: { ...route.query, round_id: newRoundId } })
  loadData()
  refreshNow()
}

onMounted(async () => {
  rounds.value = await fetchRounds()
  await loadData()
  startPolling()
})

onUnmounted(() => {
  stopPolling()
})
</script>

<template>
  <div class="min-h-screen p-6">
    <div class="mx-auto max-w-7xl space-y-4">
      <PageHeader :meta="meta" />

      <!-- Success banner -->
      <div
        v-if="successMsg"
        class="flex items-center gap-2.5 rounded border border-green-300 bg-green-50 px-4 py-3 text-sm text-green-800"
      >
        <span class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-green-500 text-[11px] font-bold text-white">
          ✓
        </span>
        {{ successMsg }}
      </div>

      <!-- Error banner -->
      <div
        v-if="errorMessage"
        class="flex items-start gap-2.5 rounded border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-800"
      >
        <span class="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-rose-500 text-[11px] font-bold text-white">
          ✕
        </span>
        <p>{{ errorMessage }}</p>
      </div>

      <!-- Round selector with status -->
      <div
        v-if="rounds.length > 0"
        class="flex flex-wrap items-center gap-3 rounded border border-slate-200 bg-white px-4 py-3"
      >
        <label class="font-mono text-[11px] font-medium uppercase tracking-wider text-slate-400">
          Voting Round
        </label>
        <select
          class="rounded border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-100"
          :value="roundId"
          @change="onRoundChange(($event.target as HTMLSelectElement).value)"
        >
          <option
            v-for="round in rounds"
            :key="round.id"
            :value="round.id"
          >
            {{ round.name }}
          </option>
        </select>

        <!-- Round status badge -->
        <span
          v-if="currentRound"
          class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium"
          :class="currentRound.status === 'Closed' ? 'bg-slate-100 text-slate-500 border border-slate-200' : currentRound.status === 'Open' ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-slate-50 text-slate-400 border border-slate-200'"
        >
          <span
            class="h-1.5 w-1.5 rounded-full"
            :class="currentRound.status === 'Closed' ? 'bg-slate-400' : currentRound.status === 'Open' ? 'bg-green-500' : 'bg-slate-400'"
          ></span>
          {{ currentRound.status ?? 'Unknown' }}
        </span>

        <!-- Date range -->
        <span v-if="currentRound?.start_date || currentRound?.end_date" class="text-xs text-slate-400">
          {{ currentRound?.start_date ? formatDateShort(currentRound.start_date) : '—' }}
          –
          {{ currentRound?.end_date ? formatDateShort(currentRound.end_date) : '—' }}
        </span>

        <!-- Live indicator -->
        <span
          v-if="isLive && !isLocked"
          class="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-600 ring-1 ring-emerald-200"
          title="Auto-refreshing every 10 seconds"
        >
          <span class="relative flex h-2 w-2">
            <span class="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
            <span class="relative inline-flex h-2 w-2 rounded-full bg-emerald-500"></span>
          </span>
          Live
        </span>

        <!-- Locked indicator -->
        <span
          v-if="isLocked"
          class="inline-flex items-center gap-1 text-xs font-medium text-amber-600"
        >
          <svg class="h-3.5 w-3.5" viewBox="0 0 20 20" fill="none">
            <rect x="4.5" y="9" width="11" height="7" rx="1.5" stroke="currentColor" stroke-width="1.5" />
            <path d="M7 9V6.5a3 3 0 0 1 6 0V9" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
          </svg>
          Locked
        </span>

        <!-- Last updated -->
        <span v-if="lastUpdated && !loading" class="text-[10px] text-slate-400 tabular-nums">
          {{ lastUpdated.toLocaleTimeString() }}
        </span>

        <!-- Refresh button -->
        <button
          type="button"
          class="inline-flex items-center gap-1 rounded px-1.5 py-1 text-xs text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
          title="Refresh now"
          @click="refreshNow()"
        >
          <svg class="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
            <path fill-rule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clip-rule="evenodd" />
          </svg>
        </button>

        <!-- Quorum info -->
        <span v-if="tallyData?.quorum" class="ml-auto text-xs text-slate-400">
          Quorum: {{ tallyData.quorum.total_voters }}/{{ tallyData.quorum.quorum_required }}
          <span v-if="tallyData.quorum.quorum_met" class="text-green-600">✓</span>
          <span v-else class="text-rose-600">✕</span>
        </span>
      </div>

      <!-- No rounds state -->
      <div v-if="!loading && rounds.length === 0" class="rounded border border-slate-200 bg-white p-12 text-center">
        <div class="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-slate-100">
          <svg class="h-7 w-7 text-slate-400" viewBox="0 0 20 20" fill="currentColor">
            <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clip-rule="evenodd" />
          </svg>
        </div>
        <p class="text-lg font-semibold text-slate-400">No voting rounds</p>
        <p class="mt-1 text-sm text-slate-400">Create a voting round first to see results and manage selections.</p>
      </div>

      <!-- Loading skeleton -->
      <div v-else-if="loading" class="rounded border border-slate-200 bg-white p-12 text-center">
        <div class="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-blue-500 border-t-transparent"></div>
        <p class="mt-3 text-sm text-slate-400">Loading results...</p>
      </div>

      <!-- Empty state -->
      <div v-else-if="!tallyData?.candidates?.length" class="rounded border border-slate-200 bg-white p-12 text-center">
        <p class="text-lg font-semibold text-slate-400">No candidates found</p>
        <p class="mt-1 text-sm text-slate-400">Vote tally data is not available for this round yet.</p>
      </div>

      <!-- Results Table -->
      <div v-else class="overflow-hidden rounded border border-slate-200 bg-white">
        <div class="overflow-x-auto">
          <table class="w-full border-collapse text-sm">
            <thead>
              <tr class="border-b border-slate-100 bg-slate-50/80">
                <th class="px-4 py-3 text-left font-mono text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  Candidate Info
                </th>
                <th class="px-4 py-3 text-center font-mono text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  Approve
                </th>
                <th class="px-4 py-3 text-center font-mono text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  Reject
                </th>
                <th class="px-4 py-3 text-center font-mono text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  Abstain
                </th>
                <th class="px-4 py-3 text-center font-mono text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  Status
                </th>
                <th class="px-4 py-3 text-center font-mono text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  My Vote
                </th>
                <th v-if="canManage" class="px-4 py-3 text-center font-mono text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  Action
                </th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-50">
              <tr
                v-for="candidate in tallyData.candidates"
                :key="candidate.candidate_id"
                class="transition-colors hover:bg-slate-50/50"
                :class="candidate.candidate_status === 'Selected'
                  ? 'bg-green-50/30'
                  : candidate.candidate_status === 'Not Selected'
                    ? 'bg-rose-50/30'
                    : ''"
              >
                <!-- Candidate Info -->
                <td class="px-4 py-3">
                  <div class="flex items-start gap-3">
                    <div
                      class="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-100 to-blue-50 text-xs font-bold text-blue-600 ring-1 ring-blue-100"
                    >
                      {{ candidate.candidate_name?.charAt(0)?.toUpperCase() ?? '?' }}
                    </div>
                    <div class="min-w-0 space-y-1">
                      <p
                        class="truncate text-sm font-semibold"
                        :class="candidate.candidate_status === 'Selected'
                          ? 'text-green-700'
                          : candidate.candidate_status === 'Not Selected'
                            ? 'text-rose-700'
                            : 'text-slate-800'"
                      >
                        {{ candidate.candidate_name ?? 'Unknown' }}
                      </p>
                      <p class="truncate text-xs text-slate-400">
                        <template v-if="candidate.candidate_province">{{ candidate.candidate_province }}</template>
                        <template v-if="candidate.candidate_province && candidate.candidate_ngo"> · </template>
                        <template v-if="candidate.candidate_ngo">{{ candidate.candidate_ngo }}</template>
                        <template v-if="!candidate.candidate_province && !candidate.candidate_ngo">ID: {{ candidate.candidate_id }}</template>
                      </p>
                      <!-- Score badges row -->
                      <div class="mt-1 flex flex-wrap items-center gap-1.5">
                        <!-- Exam score -->
                        <span
                          v-if="candidate.exam_score != null"
                          class="inline-flex items-center gap-0.5 rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-medium text-indigo-600 ring-1 ring-indigo-100"
                          title="Exam Score"
                        >
                          <svg class="h-3 w-3" viewBox="0 0 20 20" fill="currentColor">
                            <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
                            <path fill-rule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 4a1 1 0 000 2h.01a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3zm-3 4a1 1 0 100 2h.01a1 1 0 100-2H7zm3 0a1 1 0 100 2h3a1 1 0 100-2h-3z" clip-rule="evenodd" />
                          </svg>
                          {{ candidate.exam_score }}%
                        </span>
                        <!-- Exam rank -->
                        <span
                          v-if="candidate.exam_rank != null"
                          class="inline-flex items-center gap-0.5 rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-medium text-indigo-600 ring-1 ring-indigo-100"
                          title="Exam Rank"
                        >
                          #{{ candidate.exam_rank }}
                        </span>
                        <!-- Assessment percent -->
                        <span
                          v-if="candidate.assessment_percent != null"
                          class="inline-flex items-center gap-0.5 rounded bg-teal-50 px-1.5 py-0.5 text-[10px] font-medium text-teal-600 ring-1 ring-teal-100"
                          title="Assessment Score"
                        >
                          <svg class="h-3 w-3" viewBox="0 0 20 20" fill="currentColor">
                            <path d="M10.394 2.08a1 1 0 00-.788 0l-7 3a1 1 0 000 1.84L5.25 8.051a.999.999 0 01.356-.257l4-1.714a1 1 0 11.788 1.838L7.667 9.088l1.94.831a1 1 0 00.787 0l7-3a1 1 0 000-1.838l-7-3zM3.31 9.397L5 10.12v4.102a8.969 8.969 0 00-1.05-.174 1 1 0 01-.89-.89 11.115 11.115 0 01.25-3.762zM9.3 16.573A9.026 9.026 0 007 14.935v-3.957l1.818.78a3 3 0 002.364 0l5.508-2.361a11.026 11.026 0 01.25 3.762 1 1 0 01-.89.89 8.968 8.968 0 00-5.35 2.524 1 1 0 01-1.4 0zM6 18a1 1 0 001-1v-2.065a8.935 8.935 0 00-2-.712V17a1 1 0 001 1z" />
                          </svg>
                          AS: {{ candidate.assessment_percent }}%
                        </span>
                        <!-- Investigation recommendation -->
                        <span
                          v-if="candidate.investigation_recommendation"
                          class="inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-medium ring-1"
                          :class="candidate.investigation_recommendation === 'Recommend'
                            ? 'bg-emerald-50 text-emerald-600 ring-emerald-100'
                            : 'bg-amber-50 text-amber-600 ring-amber-100'"
                          title="Home Investigation"
                        >
                          <svg class="h-3 w-3" viewBox="0 0 20 20" fill="currentColor">
                            <path fill-rule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd" />
                          </svg>
                          {{ candidate.investigation_recommendation === 'Recommend' ? 'Rec.' : 'Not Rec.' }}
                        </span>
                        <!-- School name -->
                        <span
                          v-if="candidate.candidate_school"
                          class="inline-flex items-center gap-0.5 rounded bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-500 ring-1 ring-slate-100"
                          title="School"
                        >
                          <svg class="h-3 w-3" viewBox="0 0 20 20" fill="currentColor">
                            <path d="M10.394 2.08a1 1 0 00-.788 0l-7 3a1 1 0 000 1.84L5.25 8.051a.999.999 0 01.356-.257l4-1.714a1 1 0 11.788 1.838L7.667 9.088l1.94.831a1 1 0 00.787 0l7-3a1 1 0 000-1.838l-7-3zM3.31 9.397L5 10.12v4.102a8.969 8.969 0 00-1.05-.174 1 1 0 01-.89-.89 11.115 11.115 0 01.25-3.762zM9.3 16.573A9.026 9.026 0 007 14.935v-3.957l1.818.78a3 3 0 002.364 0l5.508-2.361a11.026 11.026 0 01.25 3.762 1 1 0 01-.89.89 8.968 8.968 0 00-5.35 2.524 1 1 0 01-1.4 0zM6 18a1 1 0 001-1v-2.065a8.935 8.935 0 00-2-.712V17a1 1 0 001 1z" />
                          </svg>
                          {{ candidate.candidate_school }}
                        </span>
                      </div>
                    </div>
                  </div>
                </td>

                <!-- Approve -->
                <td class="px-4 py-3 text-center">
                  <span class="inline-flex items-center gap-1 rounded bg-green-50 px-2.5 py-1 text-sm font-semibold text-green-700">
                    <svg class="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                      <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd" />
                    </svg>
                    {{ candidate.approve }}
                  </span>
                </td>

                <!-- Reject -->
                <td class="px-4 py-3 text-center">
                  <span class="inline-flex items-center gap-1 rounded bg-rose-50 px-2.5 py-1 text-sm font-semibold text-rose-700">
                    <svg class="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                      <path fill-rule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clip-rule="evenodd" />
                    </svg>
                    {{ candidate.reject }}
                  </span>
                </td>

                <!-- Abstain -->
                <td class="px-4 py-3 text-center">
                  <span class="inline-flex items-center gap-1 rounded bg-slate-100 px-2.5 py-1 text-sm font-semibold text-slate-500">
                    <svg class="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                      <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM7 9a1 1 0 000 2h6a1 1 0 100-2H7z" clip-rule="evenodd" />
                    </svg>
                    {{ candidate.abstain }}
                  </span>
                </td>

                <!-- Status -->
                <td class="px-4 py-3 text-center">
                  <span
                    class="inline-block rounded border px-2 py-1 text-xs font-medium"
                    :class="statusBadgeClass(candidate.candidate_status)"
                  >
                    {{ formatStatus(candidate.candidate_status) }}
                  </span>
                </td>

                <!-- My Vote -->
                <td class="px-4 py-3 text-center">
                  <span
                    v-if="candidate.my_vote"
                    class="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium"
                    :class="voteBadgeClass(candidate.my_vote)"
                  >
                    <template v-if="candidate.my_vote === 'Approve'">
                      <svg class="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                        <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd" />
                      </svg>
                    </template>
                    <template v-else-if="candidate.my_vote === 'Reject'">
                      <svg class="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                        <path fill-rule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clip-rule="evenodd" />
                      </svg>
                    </template>
                    <template v-else>
                      <svg class="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                        <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM7 9a1 1 0 000 2h6a1 1 0 100-2H7z" clip-rule="evenodd" />
                      </svg>
                    </template>
                    {{ candidate.my_vote }}
                  </span>
                  <span
                    v-else
                    class="text-xs text-slate-300"
                  >
                    —
                  </span>
                </td>

                <!-- Action (user must be manager) -->
                <td v-if="canManage" class="px-4 py-3 text-center">
                  <div class="flex items-center justify-center gap-2">
                    <button
                      type="button"
                      :disabled="updatingId === candidate.candidate_id || candidate.candidate_status === 'Selected' || candidate.candidate_status === 'Not Selected' || isLocked"
                      class="inline-flex items-center gap-1 rounded px-3 py-1.5 text-xs font-medium transition-all disabled:cursor-not-allowed disabled:opacity-50"
                      :class="candidate.candidate_status === 'Selected'
                        ? 'bg-green-100 text-green-700 border border-green-200 cursor-default'
                        : 'bg-green-600 text-white hover:bg-green-700 border border-transparent shadow-sm'"
                      @click="candidate.candidate_status !== 'Selected' && handleSelectStatus(candidate.candidate_id, 'Selected')"
                    >
                      <svg v-if="updatingId === candidate.candidate_id" class="h-3 w-3 animate-spin" viewBox="0 0 24 24">
                        <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" fill="none" />
                        <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      <svg v-else class="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                        <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd" />
                      </svg>
                      {{ candidate.candidate_status === 'Selected' ? 'Selected' : 'Select' }}
                    </button>

                    <button
                      type="button"
                      :disabled="updatingId === candidate.candidate_id || candidate.candidate_status === 'Not Selected' || candidate.candidate_status === 'Selected' || isLocked"
                      class="inline-flex items-center gap-1 rounded px-3 py-1.5 text-xs font-medium transition-all disabled:cursor-not-allowed disabled:opacity-50"
                      :class="candidate.candidate_status === 'Not Selected'
                        ? 'bg-rose-100 text-rose-700 border border-rose-200 cursor-default'
                        : 'bg-rose-600 text-white hover:bg-rose-700 border border-transparent shadow-sm'"
                      @click="candidate.candidate_status !== 'Not Selected' && handleSelectStatus(candidate.candidate_id, 'Not Selected')"
                    >
                      <svg v-if="updatingId === candidate.candidate_id" class="h-3 w-3 animate-spin" viewBox="0 0 24 24">
                        <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" fill="none" />
                        <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      <svg v-else class="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                        <path fill-rule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clip-rule="evenodd" />
                      </svg>
                      {{ candidate.candidate_status === 'Not Selected' ? 'Rejected' : 'Reject' }}
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Table footer -->
        <div class="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-xs text-slate-400">
          <span>{{ tallyData.candidates.length }} candidate{{ tallyData.candidates.length !== 1 ? 's' : '' }}</span>
          <span v-if="tallyData.round">Method: {{ tallyData.round.voting_method }}</span>
        </div>
      </div>
    </div>
  </div>
</template>
