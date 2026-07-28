<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import type { Candidate } from '../types/index'
import { formatDate } from '../types/index'
import { fetchCandidateAssessmentResult, type CandidateAssessmentResult } from '@/features/CandidateList/services/candidateService'

const props = defineProps<{
  candidate: Candidate
}>()

// Fetch real assessment result from the backend
const assessmentResult = ref<CandidateAssessmentResult | null>(null)
const assessmentLoading = ref(true)

async function loadAssessmentResult() {
  if (!props.candidate?.id) return
  assessmentLoading.value = true
  try {
    assessmentResult.value = await fetchCandidateAssessmentResult(Number(props.candidate.id))
  } catch (e) {
    console.error('Failed to load assessment result:', e)
    assessmentResult.value = null
  } finally {
    assessmentLoading.value = false
  }
}

onMounted(loadAssessmentResult)
watch(() => props.candidate?.id, () => {
  if (props.candidate?.id) loadAssessmentResult()
})

// Compute exam result info
const examInfo = computed(() => {
  const score = props.candidate?.examScore ?? 0
  const result = props.candidate?.examResult
  const isPass = result === 'pass'
  return {
    score,
    total: 100,
    isPass,
    resultLabel: isPass ? 'Pass' : result === 'fail' ? 'Fail' : 'N/A',
  }
})

// Compute assessment info from real assessment result
const assessmentInfo = computed(() => {
  if (!assessmentResult.value) {
    return {
      score: 0,
      threshold: 0,
      isAbove: false,
      label: 'Not assessed',
      status: 'pending' as const,
    }
  }
  const score = assessmentResult.value.total_score
  const threshold = assessmentResult.value.pass_threshold
  const passed = assessmentResult.value.passed
  return {
    score,
    threshold,
    isAbove: passed,
    label: passed ? 'Passed' : 'Failed',
    status: passed ? 'passed' as const : 'failed' as const,
  }
})

// Compute investigation status
const investigationInfo = computed(() => {
  const status = props.candidate?.status
  const isInvestigating = status === 'investigating'
  const isAssessed = status === 'assessed' || status === 'approved'
  return {
    status,
    isInvestigating,
    isComplete: isAssessed,
    label: isInvestigating ? 'In progress' : isAssessed ? 'Completed' : 'Pending',
    color: isInvestigating ? 'blue' : isAssessed ? 'green' : 'slate',
  }
})

// Investigation evaluation info (from completed home investigation)
const investigationEval = computed(() => {
  const rec = props.candidate?.investigationRecommendation
  return {
    hasData: !!props.candidate?.investigationStatus,
    recommendation: rec || '—',
    reason: props.candidate?.investigationReason || '—',
    isRecommended: rec === 'Recommend',
  }
})
</script>

<template>
  <div class="space-y-6">
    <!-- Summary Cards -->
    <div class="grid grid-cols-1 gap-4 md:grid-cols-3">
      <!-- Exam Total Card -->
      <div class="rounded-lg border border-slate-200 bg-white p-5">
        <h4 class="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
          Exam Total
        </h4>
        <div class="mb-3">
          <span class="text-3xl font-bold text-slate-900">{{ examInfo.score }}</span>
          <span class="text-lg text-slate-400"> / {{ examInfo.total }}</span>
        </div>
        <div>
          <span
            :class="[
              'inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium',
              examInfo.isPass
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-red-50 text-red-700',
            ]"
          >
            {{ examInfo.resultLabel }}
          </span>
        </div>
      </div>

      <!-- Assessment Card (Interest Assessment) -->
      <div class="rounded-lg border border-slate-200 bg-white p-5">
        <h4 class="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
          Assessment
        </h4>

        <!-- Loading State -->
        <div v-if="assessmentLoading" class="flex items-center gap-2 py-2">
          <svg class="h-4 w-4 animate-spin text-slate-400" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          <span class="text-sm text-slate-400">Loading...</span>
        </div>

        <!-- Not Assessed -->
        <template v-else-if="!assessmentResult">
          <div class="mb-2">
            <span class="text-3xl font-bold text-slate-300">—</span>
          </div>
          <div>
            <span class="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-500">
              Not assessed
            </span>
          </div>
        </template>

        <!-- Assessment Result -->
        <template v-else>
          <div class="mb-1">
            <span class="text-3xl font-bold" :class="assessmentInfo.status === 'passed' ? 'text-emerald-600' : 'text-red-600'">
              {{ assessmentResult.total_score }}%
            </span>
          </div>
          <div class="mb-2 text-xs text-slate-400">
            Threshold: {{ assessmentResult.pass_threshold }}%
          </div>
          <div class="flex items-center gap-2">
            <span
              :class="[
                'inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium',
                assessmentInfo.status === 'passed'
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-red-50 text-red-700',
              ]"
            >
              {{ assessmentInfo.label }}
            </span>
            <span v-if="assessmentResult.submitted_at" class="text-xs text-slate-400">
              {{ formatDate(assessmentResult.submitted_at) }}
            </span>
          </div>
          <div class="mt-1.5 text-[11px] text-slate-400">
            {{ assessmentResult.form_name }}
          </div>
        </template>
      </div>

      <!-- Investigation Card -->
      <div class="rounded-lg border border-slate-200 bg-white p-5">
        <h4 class="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
          Investigation
        </h4>
        <div class="mb-3">
          <span v-if="investigationEval.hasData" class="text-3xl font-bold" :class="investigationEval.isRecommended ? 'text-emerald-600' : 'text-red-500'">
            {{ investigationEval.isRecommended ? '✓' : '✗' }}
          </span>
          <span v-else class="text-3xl font-bold text-slate-400">—</span>
        </div>
        <div>
          <span
            v-if="investigationEval.hasData"
            :class="[
              'inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium',
              investigationEval.isRecommended
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-red-50 text-red-700',
            ]"
          >
            {{ investigationEval.recommendation }}
          </span>
          <span
            v-else
            class="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600"
          >
            Pending
          </span>
        </div>
      </div>
    </div>

    <!-- Evaluation Details -->
    <div class="rounded-lg border border-slate-200 bg-white p-5">
      <h4 class="mb-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
        Evaluation Details
      </h4>

      <!-- Loading: waiting for assessment result to load -->
      <div v-if="assessmentLoading" class="flex items-center gap-2 py-4">
        <svg class="h-4 w-4 animate-spin text-slate-400" fill="none" viewBox="0 0 24 24">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
        <span class="text-sm text-slate-400">Loading...</span>
      </div>

      <!-- Not yet assessed -->
      <div v-else-if="!assessmentResult" class="py-4 text-center text-sm text-slate-400">
        No assessment has been completed yet.
      </div>

      <!-- Assessment details from real submission -->
      <template v-else>
        <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label class="mb-1 block text-xs font-medium text-slate-500">Evaluated By</label>
            <p class="text-sm font-medium text-slate-900">{{ assessmentResult.evaluated_by || '—' }}</p>
          </div>
          <div>
            <label class="mb-1 block text-xs font-medium text-slate-500">Evaluation Date</label>
            <p class="text-sm text-slate-900">{{ assessmentResult.submitted_at ? formatDate(assessmentResult.submitted_at) : '—' }}</p>
          </div>
        </div>
        <div class="mt-4">
          <label class="mb-1 block text-xs font-medium text-slate-500">Assessment Form</label>
          <p class="text-sm text-slate-700">{{ assessmentResult.form_name }}</p>
        </div>
      </template>
    </div>

    <!-- Home Investigation Recommendation -->
    <div v-if="investigationEval.hasData" class="rounded-lg border border-slate-200 bg-white p-5">
      <h4 class="mb-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
        <svg class="h-4 w-4 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
        </svg>
        Home Investigation Outcome
      </h4>
      <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label class="mb-1 block text-xs font-medium text-slate-500">Recommendation</label>
          <p class="text-sm font-semibold" :class="investigationEval.isRecommended ? 'text-emerald-700' : 'text-red-700'">
            {{ investigationEval.recommendation }}
          </p>
        </div>
        <div>
          <label class="mb-1 block text-xs font-medium text-slate-500">Reason</label>
          <p class="text-sm text-slate-700">{{ investigationEval.reason }}</p>
        </div>
      </div>
    </div>
  </div>
</template>
