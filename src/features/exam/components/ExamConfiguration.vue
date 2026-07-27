<script setup lang="ts">
import { ref, computed, watch, toRef } from 'vue'
import { useExamConfig, defaultExamConfig } from '../service/useExamConfig'
import { useSubjects } from '../service/useSubjects'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import ExamConfigPreview from './ExamConfigPreview.vue'

const props = defineProps<{
  campaignId: number | null
}>()

const campaignIdRef = toRef(props, 'campaignId')

const { config, isSaving, lastSavedFormatted, saveConfiguration, resetConfiguration, validateConfiguration, loading, error: configError } = useExamConfig(campaignIdRef)
const { isValidWeight, totalWeight, currentCampaignId, setCampaignId } = useSubjects()

watch(() => props.campaignId, (newVal) => {
  setCampaignId(newVal ?? null)
}, { immediate: true })

const overallPassMark = ref(config.value.overallPassMark)
const perSubjectMin = ref(config.value.perSubjectMin)
const mustPassEverySubject = ref(config.value.mustPassEverySubject)

const saveSuccess = ref(false)
const saveError = ref<string | null>(null)
const errors = ref<Record<string, string>>({})

// Watch for external config changes
watch(config, (newConfig) => {
  overallPassMark.value = newConfig.overallPassMark
  perSubjectMin.value = newConfig.perSubjectMin
  mustPassEverySubject.value = newConfig.mustPassEverySubject
})

// Live preview sample scores
const sampleScores = ref([78, 71, 80, 30])

const weightedScore = computed(() => {
  const sum = sampleScores.value.reduce((a: number, b: number) => a + b, 0)
  return (sum / sampleScores.value.length).toFixed(1)
})

const previewResult = computed(() => {
  const score = parseFloat(weightedScore.value)
  if (mustPassEverySubject.value && sampleScores.value.some((s: number) => s < perSubjectMin.value)) {
    return 'FAIL'
  }
  return score >= overallPassMark.value ? 'PASS' : 'FAIL'
})

const previewResultColor = computed(() => {
  return previewResult.value === 'PASS'
    ? { bg: '#DCFCE7', text: '#16A34A' }
    : { bg: '#FEE2E2', text: '#DC2626' }
})

const canSave = computed(() => {
  return props.campaignId !== null
})

function validate(): boolean {
  const result = validateConfiguration({
    overallPassMark: overallPassMark.value,
    perSubjectMin: perSubjectMin.value,
    mustPassEverySubject: mustPassEverySubject.value,
  })
  errors.value = result.errors
  return result.valid
}

async function saveConfig() {
  saveSuccess.value = false
  saveError.value = null

  if (!validate()) return

  // Validate subject weights total 100%
  if (!isValidWeight.value) {
    saveError.value = `Weights must total 100% (currently ${totalWeight.value}%). Please adjust subject weights in the table above.`
    return
  }

  const result = await saveConfiguration({
    overallPassMark: overallPassMark.value,
    perSubjectMin: perSubjectMin.value,
    mustPassEverySubject: mustPassEverySubject.value,
  })

  if (result.success) {
    saveSuccess.value = true
    setTimeout(() => {
      saveSuccess.value = false
    }, 3000)
  } else if (!result.success && result.errors) {
    saveError.value = Object.values(result.errors)[0] ?? null
  }
}

function resetConfig() {
  resetConfiguration()
  saveSuccess.value = false
  saveError.value = null
  errors.value = {}
  // Reset local refs to defaults from service
  overallPassMark.value = defaultExamConfig.overallPassMark
  perSubjectMin.value = defaultExamConfig.perSubjectMin
  mustPassEverySubject.value = defaultExamConfig.mustPassEverySubject
}
</script>

<template>
  <div class="rounded bg-white shadow-sm ring-1 ring-slate-200/60">
    <!-- Header -->
    <div class="flex items-center justify-between border-b border-slate-100 px-6 py-4">
      <div>
        <h3 class="text-sm font-semibold text-slate-800">Pass / Fail Thresholds</h3>
        <p class="mt-0.5 text-xs text-slate-400">Configure grading thresholds</p>
      </div>
      <div v-if="lastSavedFormatted" class="text-xs text-slate-400">
        Last saved: {{ lastSavedFormatted }}
      </div>
    </div>

    <!-- Form Fields -->
    <div class="space-y-5 px-6 py-5">
      <!-- Overall Pass Mark -->
      <div>
        <label class="mb-1.5 block text-xs font-medium text-slate-700">Overall Pass Mark</label>
        <div class="relative">
          <BaseInput
            :model-value="String(overallPassMark)"
            type="number"
            min="0"
            max="100"
            class="!w-full pr-8"
            @update:model-value="overallPassMark = Number($event)"
          />
          <span class="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">%</span>
        </div>
        <p v-if="errors.overallPassMark" class="mt-1 text-xs text-rose-500">{{ errors.overallPassMark }}</p>
        <p v-else class="mt-1 text-xs text-slate-400">Minimum overall score required to pass the exam.</p>
      </div>

      <!-- Per-Subject Minimum -->
      <div>
        <label class="mb-1.5 block text-xs font-medium text-slate-700">Per-Subject Minimum</label>
        <div class="relative">
          <BaseInput
            :model-value="String(perSubjectMin)"
            type="number"
            min="0"
            max="100"
            class="!w-full pr-8"
            @update:model-value="perSubjectMin = Number($event)"
          />
          <span class="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">%</span>
        </div>
        <p v-if="errors.perSubjectMin" class="mt-1 text-xs text-rose-500">{{ errors.perSubjectMin }}</p>
        <p v-else class="mt-1 text-xs text-slate-400">Minimum score required for each individual subject.</p>
      </div>

      <!-- Must Pass Every Subject -->
      <div class="border-t border-slate-100 pt-4">
        <label class="flex items-center gap-3 cursor-pointer group">
          <div class="relative flex items-center">
            <input
              v-model="mustPassEverySubject"
              type="checkbox"
              class="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 transition-colors"
            />
          </div>
          <div>
            <span class="text-sm font-medium text-slate-700 group-hover:text-slate-900 transition-colors">Must Pass Every Subject</span>
            <p class="text-xs text-slate-400">If checked, failing any single subject results in an overall fail.</p>
          </div>
        </label>
      </div>
    </div>

    <ExamConfigPreview
      :sample-scores="sampleScores"
      :weighted-score="weightedScore"
      :preview-result="previewResult"
      :preview-result-color="previewResultColor"
    />

    <!-- Feedback Messages -->
    <div v-if="saveSuccess || saveError" class="border-t border-slate-100 px-6 py-3">
      <Transition
        enter-active-class="transition duration-200 ease-out"
        enter-from-class="opacity-0 -translate-y-1"
        enter-to-class="opacity-100 translate-y-0"
        leave-active-class="transition duration-150 ease-in"
        leave-from-class="opacity-100"
        leave-to-class="opacity-0"
      >
        <div
          v-if="saveSuccess"
          class="flex items-center gap-2 rounded bg-emerald-50 px-4 py-2.5 text-sm text-emerald-700"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M22 11.08V12a10 10 0 11-5.93-9.14" />
            <polyline points="22 4 12 14.01 9 11.01" />
          </svg>
          Configuration saved successfully!
        </div>
        <div
          v-else-if="saveError"
          class="flex items-center gap-2 rounded bg-rose-50 px-4 py-2.5 text-sm text-rose-700"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
          {{ saveError }}
        </div>
      </Transition>
    </div>

    <!-- Footer -->
    <div class="flex items-center justify-between border-t border-slate-100 px-6 py-4">
      <BaseButton
        @click="resetConfig"
        variant="secondary"
      >
        Reset to Default
      </BaseButton>
      <BaseButton
        @click="saveConfig"
        :disabled="isSaving || !canSave"
        :loading="isSaving"
        variant="primary"
      >
        Save Configuration
      </BaseButton>
    </div>
  </div>
</template>
