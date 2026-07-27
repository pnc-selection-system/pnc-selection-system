<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import PageHeader from '../Components/PageHeader.vue'
import AssessmentTabs from '../Components/AssessmentTabs.vue'
import QuestionPalette from '../Components/QuestionPalette.vue'
import FormCanvas from '../Components/FormCanvas.vue'
import RecordResponseForm from '../Components/RecordResponseForm.vue'
import ResponseResultsTable from '../Components/ResponseResultsTable.vue'
import { useAssessmentFormStore } from '../store/useAssessmentFormStore'
import { clearProfileCache } from '@/composables/useRoutePrefetch'
import { cloneFormFromYear, fetchAllResponses, fetchFirstCampaign, fetchPageMeta, submitResponse } from '../service/service'
import { fetchCampaignThresholds, saveOverallThreshold } from '@/features/exam/service/examThresholdService'
import type { PageMeta, Question, QuestionType } from '../types/question'
import type { AssessmentResponse, CandidateResult } from '../types/response'

type AssessmentTab = 'builder' | 'record' | 'results'

const store = useAssessmentFormStore()

const meta = ref<PageMeta>({
  breadcrumb: [],
  title: 'Interest Assessment',
  roles: [],
  reqRange: ['', ''],
})
const activeTab = ref<AssessmentTab>('builder')
const results = ref<CandidateResult[]>([])

// Local builder draft - only committed to the store on "Save form"
const draftQuestions = ref<Question[]>([])
const draftThreshold = ref(60)

// Track selected options and scales separately for better reactivity
const selectedOptions = ref<Record<string, string>>({})
const selectedScales = ref<Record<string, number>>({})

const isSaving = ref(false)
const isSubmitting = ref(false)
const activeCampaign = ref<{ id: number; name: string; year: number } | null>(null)
const formName = computed(() => {
  // Always use the active campaign's year for the form name
  if (activeCampaign.value) return `Interest Assessment ${activeCampaign.value.year}`
  if (store.activeForm?.name) return store.activeForm.name
  return 'Interest Assessment'
})

function addQuestion(type: QuestionType) {
  const defaultTitles: Record<QuestionType, string> = {
    short_text: 'New short text question',
    single_choice: 'New single choice question',
    multi_choice: 'New multi choice question',
    scale_1_5: 'New scale question',
  }
  draftQuestions.value = [
    ...draftQuestions.value,
    {
      id: `q${Date.now()}`,
      order: draftQuestions.value.length + 1,
      title: defaultTitles[type],
      type,
      weight: 1,
      options: type === 'single_choice' || type === 'multi_choice' ? ['Option A', 'Option B'] : undefined,
    },
  ]
}

async function handleCloneFromYear(year: string) {
  try {
    draftQuestions.value = await cloneFormFromYear(year)
    ElMessage.success(`Form cloned from ${year}`)
  } catch (e: any) {
    ElMessage.warning(e?.message || `No data available for year ${year}`)
  }
}

function handleScaleSelect(questionId: string, value: number) {
  selectedScales.value[questionId] = value
}

function handleOptionSelect(questionId: string, option: string) {
  const question = draftQuestions.value.find(q => q.id === questionId)
  if (!question) return
  
  if (question.type === 'multi_choice') {
    const current = selectedOptions.value[questionId]?.split(',') || []
    const updated = current.includes(option)
      ? current.filter((o) => o !== option)
      : [...current, option]
    selectedOptions.value[questionId] = updated.join(',')
  } else {
    selectedOptions.value[questionId] = option
  }
}

async function handleSave() {
  isSaving.value = true
  try {
    let saved
    if (store.activeForm) {
      // Update existing form
      saved = await store.save({
        ...store.activeForm,
        questions: draftQuestions.value,
        passThreshold: draftThreshold.value,
      })
    } else {
      // Create new form — resolve campaign and default name
      const campaign = await fetchFirstCampaign()
      const campaignId = campaign?.id
      if (!campaignId) {
        ElMessage.warning('No campaign found. Create a campaign first.')
        return
      }
      const campaignYear = campaign?.year ?? new Date().getFullYear()
      saved = await store.save({
        id: '',
        campaignId,
        name: `Interest Assessment ${campaignYear}`,
        campaign: '',
        questions: draftQuestions.value,
        passThreshold: draftThreshold.value,
      })
    }
    draftQuestions.value = saved.questions

    // Also sync the pass threshold to the exam configuration (exam_thresholds table)
    if (activeCampaign.value?.id && draftThreshold.value !== undefined) {
      try {
        // Fetch existing thresholds to preserve per_subject_min and must_pass_every_subject
        const existingThresholds = await fetchCampaignThresholds(activeCampaign.value.id)
        await saveOverallThreshold(activeCampaign.value.id, {
          overall_pass_mark: draftThreshold.value,
          per_subject_min: existingThresholds.overall?.per_subject_min ?? 0,
          must_pass_every_subject: existingThresholds.overall?.must_pass_every_subject ?? false,
        })
      } catch (e) {
        console.error('Failed to sync threshold to exam config:', e)
      }
    }

    ElMessage.success('Form saved successfully!')
  } catch (e: any) {
    const errMsg = e?.response?.data?.message || e?.message || 'Failed to save form'
    ElMessage.error(errMsg)
    console.error('Save form error:', e?.response?.data || e)
  } finally {
    isSaving.value = false
  }
}

async function handleSubmitResponse(response: AssessmentResponse) {
  if (!store.activeForm?.id) {
    ElMessage.warning('No active form. Save the form first.')
    return
  }
  isSubmitting.value = true
  try {
    // Build key map: frontend question ID → schema field key
    const keyMap: Record<string, string> = {}
    store.activeForm.questions.forEach(q => {
      if (q.key) keyMap[q.id] = q.key
    })
    const result = await submitResponse(store.activeForm.id, response, keyMap)
    const score = result.score ?? 0
    const passed = result.passed ?? false
    // Use the actual pass_threshold returned by the backend (which uses the form's saved threshold)
    const threshold = result.passThreshold ?? store.activeForm.passThreshold ?? 60
    ElMessage.success(
      `Response submitted! Score: ${score}% — ${passed ? '✅ PASSED' : '❌ FAILED'} (threshold: ${threshold}%)`
    )

    // Invalidate candidate list cache so it re-fetches fresh data with updated status
    sessionStorage.setItem('candidates', JSON.stringify({ candidates: [], total: 0 }))

    // Clear the candidate profile cache so the profile page shows updated status
    clearProfileCache()

    // Reload all responses from the API so the Results tab shows persisted data
    results.value = await fetchAllResponses(store.activeForm.id)
    activeTab.value = 'results'
  } catch (e: any) {
    const errMsg = e?.response?.data?.message || e?.message || 'Failed to submit response'
    ElMessage.error(errMsg)
    console.error('Submit error:', e?.response?.data || e)
  } finally {
    isSubmitting.value = false
  }
}

onMounted(async () => {
  // Load saved data from localStorage
  try {
    const savedOptions = localStorage.getItem('pnc_selected_options')
    if (savedOptions) selectedOptions.value = JSON.parse(savedOptions)
  } catch (e) {
    console.error('Failed to load selected options:', e)
  }
  
  try {
    const savedScales = localStorage.getItem('pnc_selected_scales')
    if (savedScales) selectedScales.value = JSON.parse(savedScales)
  } catch (e) {
    console.error('Failed to load selected scales:', e)
  }
  
  try {
    const [metaData, , resultsData] = await Promise.all([
      fetchPageMeta(),
      store.load(),
      fetchAllResponses(),
    ])
    meta.value = metaData
    results.value = resultsData

    if (store.activeForm) {
      draftQuestions.value = store.activeForm.questions
      draftThreshold.value = store.activeForm.passThreshold
    }
    if (store.activeForm?.id) {
      results.value = await fetchAllResponses(store.activeForm.id)
    }
    // Fetch the active campaign so the form name shows the correct campaign year
    activeCampaign.value = await fetchFirstCampaign()

    // Load the pass threshold from the exam configuration (overall_pass_mark)
    if (activeCampaign.value?.id) {
      try {
        const thresholds = await fetchCampaignThresholds(activeCampaign.value.id)
        if (thresholds.overall?.overall_pass_mark != null) {
          draftThreshold.value = Number(thresholds.overall.overall_pass_mark)
        }
      } catch (e) {
        console.error('Failed to load exam thresholds:', e)
      }
    }

    console.log('InterestAssessment: All data loaded, setting loading to false')
  } catch (error) {
    console.error('InterestAssessment: Failed to load:', error)
  }
})
</script>

<template>
  <div class="min-h-screen p-6" style="pointer-events: auto;">
    <div class="mx-auto max-w-[1200px] space-y-4" style="pointer-events: auto;">
      <PageHeader :meta="meta" />

      <AssessmentTabs v-model="activeTab" />

      <template v-if="activeTab === 'builder'">
        <div class="grid grid-cols-1 gap-4 lg:grid-cols-[280px_1fr]">
          <QuestionPalette @add-question="addQuestion" @clone-from-year="handleCloneFromYear" />
          <FormCanvas
            :form-name="formName"
            :questions="draftQuestions"
            :pass-threshold="draftThreshold"
            :selected-options="selectedOptions"
            :selected-scales="selectedScales"
            :saving="isSaving"
            @update:questions="draftQuestions = $event"
            @update:pass-threshold="draftThreshold = $event"
            @save="handleSave"
            @select-scale="handleScaleSelect"
            @select-option="handleOptionSelect"
            @add-question="addQuestion"
          />
        </div>
      </template>

      <RecordResponseForm
        v-if="activeTab === 'record' && store.activeForm"
        :form="store.activeForm"
        :submitting="isSubmitting"
        @submit="handleSubmitResponse"
      />

      <ResponseResultsTable
        v-if="activeTab === 'results'"
        :results="results"
      />
    </div>
  </div>
</template>
