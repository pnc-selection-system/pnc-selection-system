import api from '@/plugins/axios'
import { ReportType, ReportFormat, ReportStatus, type Report, type GenerateReportPayload, type ReportApiResponse } from '../types'

function mapBackendReport(item: Record<string, unknown>): Report {
  const campaign = item.campaign as Record<string, unknown> | null
  return {
    id: String(item.id),
    name: (item.report_name as string) || '',
    type: (item.type as ReportType) || ReportType.FinalSelectedList,
    format: item.export_type === 'PDF' ? ReportFormat.PDF : ReportFormat.XLSX,
    status: (item.status as ReportStatus) || ReportStatus.Ready,
    progress: (item.progress as number) || undefined,
    downloadUrl: item.file_path ? (item.file_path as string) : undefined,
    campaign: campaign?.name ? String(campaign.name) : (campaign?.year ? String(campaign.year) : ''),
    createdAt: item.created_at as string,
    completedAt: (item.completed_at as string) || undefined,
  }
}

function mapToBackendPayload(payload: GenerateReportPayload): Record<string, unknown> {
  return {
    report_name: payload.type
      ? {
          [ReportType.FinalSelectedList]: 'Final selected list',
          [ReportType.ExamResults]: 'Exam results',
          [ReportType.InvestigationSummary]: 'Investigation summary',
          [ReportType.VotingRecord]: 'Voting record',
        }[payload.type]
      : 'Report',
    type: payload.type,
    // Database ENUM column only accepts 'PDF' or 'Excel'
    export_type: payload.format === ReportFormat.PDF ? 'PDF' : 'Excel',
    campaign_id: payload.campaign_id,
  }
}

export async function fetchReports(): Promise<Report[]> {
  const { data } = await api.get('/report-exports')
  const items = data.data
  // Handle both paginated ({ data: { data: [...] } }) and non-paginated ({ data: [...] }) responses
  const list = Array.isArray(items) ? items : (items?.data ?? [])
  return list.map(mapBackendReport)
}

export async function generateReport(payload: GenerateReportPayload): Promise<Report> {
  const backendPayload = mapToBackendPayload(payload)
  const { data } = await api.post<ReportApiResponse<Record<string, unknown>>>('/report-exports', backendPayload)
  return mapBackendReport(data.data)
}

export async function downloadReport(id: string): Promise<void> {
  // Download via axios blob to stay on the same page (no new tab)
  const response = await api.get(`/report-exports/${id}/download`, {
    responseType: 'blob',
  })

  // Extract filename from Content-Disposition header or use a default
  const disposition = response.headers?.['content-disposition']
  let filename = `report-${id}.xlsx`
  if (disposition) {
    const match = disposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/)
    if (match?.[1]) {
      filename = match[1].replace(/['"]/g, '')
    }
  }

  // Create a download link for the blob and trigger it silently
  const contentType = response.headers?.['content-type'] || 'application/octet-stream'
  const blob = new Blob([response.data], { type: contentType })
  const url = window.URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  window.URL.revokeObjectURL(url)
}

export async function getReportStatus(id: string): Promise<Report> {
  const { data } = await api.get<ReportApiResponse<Record<string, unknown>>>(`/report-exports/${id}`)
  return mapBackendReport(data.data)
}
