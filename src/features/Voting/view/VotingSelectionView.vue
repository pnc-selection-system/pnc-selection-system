<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PageHeader from '../components/PageHeader.vue'
import ShortlistPanel from '../components/ShortlistPanel.vue'
import ConsolidatedProfileCard from '../components/ConsolidatedProfileCard.vue'
import CandidateStoryNotes from '../components/CandidateStoryNotes.vue'
import VoteActions from '../components/VoteActions.vue'
import TallyPanel from '../components/TallyPanel.vue'
import LockRoundDialog from '../components/LockRoundDialog.vue'
import { useVotingStore } from '../store/useVotingStore'
import {
  fetchConsolidatedProfile,
  fetchPageMeta,
  fetchRounds,
  fetchShortlist,
  isUsingMockData,
} from '../service/service'
import type { RoundInfo } from '../service/service'
import type { ConsolidatedProfile, PageMeta, ShortlistCandidate } from '../types/candidate'
import type { VoteChoice } from '../types/vote'
import { formatDateShort } from '@/utils/date'

const route = useRoute()
const router = useRouter()
const store = useVotingStore()

const loading = ref(true)
const errorMessage = ref('')
const meta = ref<PageMeta | null>(null)
const shortlist = ref<ShortlistCandidate[]>([])
const selectedId = ref<string | null>(null)
const profile = ref<ConsolidatedProfile | null>(null)
const comment = ref('')
const isLockDialogOpen = ref(false)
const offlineMode = ref(false)
const rounds = ref<RoundInfo[]>([])
const pendingChoice = ref<VoteChoice | null>(null)
const isSubmitting = ref(false)
const noRounds = ref(false)
const currentRound = computed(() => rounds.value.find((r) => r.id === store.roundId))
const currentTally = computed(() => (selectedId.value ? store.tallyOf(selectedId.value) : { approve: 0, reject: 0, abstain: 0 }))
const currentOutcome = computed(() => (selectedId.value ? store.outcomeOf(selectedId.value) : 'Pending'))
const currentVote = computed(() => (selectedId.value ? store.myVoteOf(selectedId.value) : undefined))

function roundStatusClass(status?: string): string {
  if (status === 'Open') return 'bg-green-50 text-green-700 border border-green-200'
  if (status === 'Scheduled') return 'bg-amber-50 text-amber-700 border border-amber-200'
  if (status === 'Closed') return 'bg-slate-100 text-slate-500 border border-slate-200'
  return 'bg-slate-50 text-slate-400 border border-slate-200'
}

function roundStatusDot(status?: string): string {
  if (status === 'Open') return 'bg-green-500'
  if (status === 'Scheduled') return 'bg-amber-500'
  return 'bg-slate-400'
}



async function loadRound(roundId: string) {
  loading.value = true
  errorMessage.value = ''
  offlineMode.value = false
  selectedId.value = null
  profile.value = null
  shortlist.value = []

  try {
    await store.init(roundId)
    meta.value = await fetchPageMeta(`Round ${roundId}`)
    shortlist.value = await fetchShortlist()

    const usingMock = isUsingMockData()
    offlineMode.value = usingMock
    if (usingMock) {
      errorMessage.value = 'Backend unavailable — showing sample data'
    }
  } catch (err: any) {
    const msg = err?.message || 'Failed to load voting data'
    console.error('[Voting] Failed to load:', msg, err?.response?.data)
    errorMessage.value = msg
    offlineMode.value = false
    shortlist.value = []
  } finally {
    loading.value = false
  }

  if (shortlist.value.length > 0) {
    await selectCandidate(shortlist.value[0]!)
  }
}

async function selectCandidate(candidate: ShortlistCandidate) {
  selectedId.value = candidate.id
  comment.value = ''
  pendingChoice.value = null
  profile.value = await fetchConsolidatedProfile(candidate.id)
  await store.loadCandidate(candidate.id)
  saveCache({
    meta: meta.value,
    shortlist: shortlist.value,
    selectedId: selectedId.value,
    profile: profile.value,
  })
}

function handleSelect(choice: VoteChoice | null) {
  pendingChoice.value = choice
}

async function handleSubmitVote() {
  if (!selectedId.value || !pendingChoice.value || isSubmitting.value) return
  isSubmitting.value = true
  errorMessage.value = ''
  try {
    await store.vote(selectedId.value, pendingChoice.value, comment.value)
    pendingChoice.value = null // clear pending after successful submit
  } catch (err: any) {
    const msg = err?.message || 'Failed to submit vote. Check console for details.'
    console.error('[Voting] Vote submission failed:', msg)
    errorMessage.value = msg
    offlineMode.value = false
  } finally {
    isSubmitting.value = false
  }
}

async function handleConfirmLock() {
  await store.lockRound()
  isLockDialogOpen.value = false
}

function handleViewFinalList() {
  console.log('view final list & waitlist')
}

function onRoundChange(roundId: string) {
  router.replace({ query: { ...route.query, round_id: roundId } })
  loadRound(roundId)
}

onMounted(async () => {
  // Fetch available rounds
  rounds.value = await fetchRounds()

  if (rounds.value.length === 0) {
    noRounds.value = true
    loading.value = false
    return
  }

  const roundId = String(route.query.round_id ?? rounds.value[0]?.id)
  await loadRound(roundId)
})
</script>

<template>
  <div class="min-h-screen p-6">
    <div class="mx-auto max-w-7xl space-y-4">
      <PageHeader :meta="meta" />

      <!-- Offline / Error banner -->
      <div
        v-if="errorMessage"
        class="flex items-start gap-2.5 rounded border border-dashed px-4 py-3"
        :class="offlineMode
          ? 'border-amber-300 bg-amber-50 text-amber-800'
          : 'border-rose-300 bg-rose-50 text-rose-800'"
      >
        <span
          class="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white"
          :class="offlineMode ? 'bg-amber-500' : 'bg-rose-500'"
        >
          {{ offlineMode ? '!' : '✕' }}
        </span>
        <p class="text-sm">{{ errorMessage }}</p>
      </div>

      <!-- Round selector with status & dates -->
      <div
        v-if="rounds.length > 0"
        class="flex flex-wrap items-center gap-3 rounded border border-slate-200 bg-white px-4 py-3"
      >
        <label class="font-mono text-[11px] font-medium uppercase tracking-wider text-slate-400">
          Voting Round
        </label>
        <select
          class="rounded border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-100"
          :value="store.roundId"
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

        <!-- Current round status badge -->
        <span
          v-if="currentRound"
          class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium"
          :class="roundStatusClass(currentRound.status)"
        >
          <span class="h-1.5 w-1.5 rounded-full" :class="roundStatusDot(currentRound.status)"></span>
          {{ currentRound.status ?? 'Unknown' }}
        </span>

        <!-- Date range -->
        <span v-if="currentRound?.start_date || currentRound?.end_date" class="text-xs text-slate-400">
          {{ currentRound?.start_date ? formatDateShort(currentRound.start_date) : '—' }}
          –
          {{ currentRound?.end_date ? formatDateShort(currentRound.end_date) : '—' }}
        </span>

        <!-- Lock indicator -->
        <span
          v-if="store.isLocked"
          class="inline-flex items-center gap-1 text-xs font-medium text-amber-600"
        >
          <svg class="h-3.5 w-3.5" viewBox="0 0 20 20" fill="none">
            <rect x="4.5" y="9" width="11" height="7" rx="1.5" stroke="currentColor" stroke-width="1.5" />
            <path d="M7 9V6.5a3 3 0 0 1 6 0V9" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
          </svg>
          Locked
        </span>
      </div>

      <!-- No voting rounds state -->
      <div v-if="noRounds" class="rounded border border-slate-200 bg-white p-12 text-center">
        <div class="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-slate-100">
          <svg class="h-7 w-7 text-slate-400" viewBox="0 0 20 20" fill="currentColor">
            <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clip-rule="evenodd" />
          </svg>
        </div>
        <p class="text-lg font-semibold text-slate-400">No voting rounds</p>
        <p class="mt-1 text-sm text-slate-400">Create a voting round first to start voting.</p>
      </div>

      <VotingSkeleton v-else-if="loading" />

      <template v-else>
        <div v-if="!shortlist.length" class="rounded border border-slate-200 bg-white p-12 text-center">
          <p class="text-lg font-semibold text-slate-400">No candidates in this voting round</p>
          <p class="mt-1 text-sm text-slate-400">Add candidates via the management interface to get started.</p>
        </div>

        <div v-else class="grid grid-cols-1 gap-4 lg:grid-cols-[240px_1fr_240px]">
          <ShortlistPanel
            :candidates="shortlist"
            :selected-id="selectedId"
            :my-votes="store.myVoteByCandidate"
            @select="selectCandidate"
          />

          <div class="rounded border border-slate-200 bg-white">
            <ConsolidatedProfileCard :profile="profile" :req-tag="meta?.reqRange[0]" />
            <CandidateStoryNotes :notes="profile.storyNotes" />
            <VoteActions
              :selected="currentVote"
              :pending-choice="pendingChoice"
              v-model:comment="comment"
              :disabled="store.isLocked"
              :submitting="isSubmitting"
              @select="handleSelect"
              @submit="handleSubmitVote"
            />
          </div>

          <TallyPanel
            :tally="currentTally"
            :outcome="currentOutcome"
            :is-locked="store.isLocked"
            @lock-round="isLockDialogOpen = true"
            @view-final-list="handleViewFinalList"
          />
        </div>
      </template>
    </div>

    <LockRoundDialog v-model:open="isLockDialogOpen" :round-label="`Round ${store.roundId}`" @confirm="handleConfirmLock" />
  </div>
</template>
