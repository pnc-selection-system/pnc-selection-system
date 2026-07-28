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
    export_type: payload.format === ReportFormat.XLSX ? 'xlsx' : 'pdf',
    campaign_id: payload.campaign_id,
  }
}

export async function fetchReports(): Promise<Report[]> {
  const { data } = await api.get<ReportApiResponse<Record<string, unknown>[]>>('/report-exports')
  const items = data.data || []
  return items.map(mapBackendReport)
}

export async function generateReport(payload: GenerateReportPayload): Promise<Report> {
  const backendPayload = mapToBackendPayload(payload)
  const { data } = await api.post<ReportApiResponse<Record<string, unknown>>>('/report-exports', backendPayload)
  return mapBackendReport(data.data)
}

export async function downloadReport(id: string): Promise<void> {
  // Try dedicated download endpoint first, fall back to opening the file path
  const report = await getReportStatus(id)
  if (report.downloadUrl) {
    window.open(report.downloadUrl, '_blank')
    return
  }
  // No file to download
  console.warn('No download available for report', id)
}

export async function getReportStatus(id: string): Promise<Report> {
  const { data } = await api.get<ReportApiResponse<Record<string, unknown>>>(`/report-exports/${id}`)
  return mapBackendReport(data.data)
}
