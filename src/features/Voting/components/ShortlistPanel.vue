<script setup lang="ts">
import type { ShortlistCandidate } from '../types/candidate'
import type { VoteChoice } from '../types/vote'

const props = defineProps<{
  candidates: ShortlistCandidate[]
  selectedId?: string | null
  myVotes?: Record<string, VoteChoice>
}>()

const emit = defineEmits<{
  select: [candidate: ShortlistCandidate]
}>()

const voteBadge: Record<VoteChoice, { icon: string; classes: string }> = {
  Approve: { icon: '✓', classes: 'bg-green-100 text-green-700 border-green-200' },
  Reject: { icon: '✗', classes: 'bg-rose-100 text-rose-700 border-rose-200' },
  Abstain: { icon: '○', classes: 'bg-slate-100 text-slate-500 border-slate-200' },
}
</script>

<template>
  <div class="rounded border border-slate-200 bg-white">
    <div class="flex items-center justify-between border-b border-slate-100 px-4 py-3">
      <p class="font-mono text-[11px] font-medium uppercase tracking-wider text-slate-400">
        Shortlist · {{ candidates.length }}
      </p>
      <span class="rounded border border-blue-200 bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-600">
        Open
      </span>
    </div>

    <div class="divide-y divide-slate-50">
      <button
        v-for="candidate in candidates"
        :key="candidate.id"
        type="button"
        class="flex w-full items-center justify-between px-4 py-3 text-left transition-colors hover:bg-slate-50"
        :class="{ 'bg-blue-50/50': candidate.id === selectedId }"
        @click="emit('select', candidate)"
      >
        <span class="min-w-0 flex-1">
          <span class="flex items-center gap-2">
            <span class="block truncate text-sm font-semibold text-slate-800">{{ candidate.name }}</span>
            <span
              v-if="myVotes?.[candidate.id]"
              class="inline-flex items-center gap-0.5 rounded-full border px-1.5 py-0.5 text-[10px] font-medium"
              :class="voteBadge[myVotes[candidate.id]]?.classes ?? ''"
            >
              {{ voteBadge[myVotes[candidate.id]]?.icon }} {{ myVotes[candidate.id] }}
            </span>
          </span>            <span class="mt-0.5 flex items-center gap-2 text-xs text-slate-400">
            <span>votes {{ candidate.votesCast }}/{{ candidate.totalVoters }}</span>
            <span v-if="candidate.examScore != null" class="text-slate-300">·</span>
            <span v-if="candidate.examScore != null" class="text-slate-500">
              {{ candidate.examScore }}%
            </span>
            <span v-if="candidate.assessmentPercent != null" class="text-slate-300">·</span>
            <span v-if="candidate.assessmentPercent != null" class="text-slate-500">
              AS: {{ candidate.assessmentPercent }}%
            </span>
          </span>
        </span>
      </button>
    </div>
  </div>
</template>