<script setup lang="ts">
import { ref, onMounted } from 'vue'
import ReportFormPanel from '../components/ReportFormPanel.vue'
import RecentReportsTable from '../components/RecentReportsTable.vue'
import { fetchReports, generateReport, downloadReport } from '../services/reportExport'
import { ReportStatus } from '../types'
import type { Report, GenerateReportPayload } from '../types'

const meta = {
  breadcrumb: ['DECISION', 'REPORTS & EXPORTS'],
  title: 'Reports & exports',
  roles: ['Officer', 'Manager'],
}

const reports = ref<Report[]>([])
const isLoading = ref(false)
const isGenerating = ref(false)
const errorMessage = ref<string | null>(null)

async function loadReports() {
  isLoading.value = true
  try {
    reports.value = await fetchReports()
  } catch (error) {
    console.error('Failed to load reports:', error)
  } finally {
    isLoading.value = false
  }
}

async function handleGenerate(payload: GenerateReportPayload) {
  isGenerating.value = true
  errorMessage.value = null
  try {
    const newReport = await generateReport(payload)
    reports.value = [newReport, ...reports.value]

    if (newReport.status === ReportStatus.Ready) {
      // File is ready — auto-download it silently
      downloadReport(newReport.id).catch(() => {})
    } else if (newReport.status === ReportStatus.Failed) {
      errorMessage.value = 'Report generation failed. The report data may be empty or there was a server error.'
    } else {
      errorMessage.value = 'Report is still processing. Please try downloading later from the table.'
    }
  } catch (error: any) {
    const message = error?.response?.data?.message || error?.message || 'Failed to generate report'
    console.error('Failed to generate report:', message, error)
    errorMessage.value = message
  } finally {
    isGenerating.value = false
  }
}

async function handleDownload(id: string) {
  try {
    await downloadReport(id)
  } catch (error) {
    const message = (error as any)?.response?.data?.message || 'Failed to download report'
    errorMessage.value = message
  }
}

onMounted(() => {
  loadReports()
})
</script>

<template>
  <div class="px-6 py-6">
    <div class="mx-auto max-w-[1200px] space-y-6">
      <!-- Page Header -->
      <div>
        <nav class="flex items-center gap-2 text-xs text-slate-500 mb-2">
          <template v-for="(item, index) in meta.breadcrumb" :key="index">
            <span>{{ item }}</span>
            <span v-if="index < meta.breadcrumb.length - 1">/</span>
          </template>
        </nav>
        <h1 class="text-2xl font-bold text-slate-900">{{ meta.title }}</h1>
      </div>

      <!-- Error Alert -->
      <div
        v-if="errorMessage"
        class="rounded border border-red-200 bg-red-50 p-4 text-sm text-red-700 flex items-start gap-3"
      >
        <svg class="w-5 h-5 mt-0.5 shrink-0 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <div class="flex-1">
          <p class="font-medium">Failed to generate report</p>
          <p class="mt-1 text-red-600">{{ errorMessage }}</p>
        </div>
        <button @click="errorMessage = null" class="text-red-400 hover:text-red-600">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <!-- Content Grid -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ReportFormPanel
          :loading="isGenerating"
          @generate="handleGenerate"
        />
        <RecentReportsTable
          :reports="reports"
          @download="handleDownload"
        />
      </div>
    </div>
  </div>
</template>
