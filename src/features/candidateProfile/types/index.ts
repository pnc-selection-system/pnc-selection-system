export type CandidateStatus = 'registered' | 'exam_done' | 'exam_fail' | 'absent' | 'assessed' | 'interest_passed' | 'interest_fail' | 'investigating' | 'investigated' | 'approved' | 'rejected' | 'selected' | 'not_selected' | 'on_hold' | 'pass_interest' | 'fail_interest'

export type ExamResult = 'pass' | 'fail' | null

export interface Candidate {
  id: string
  studentId: string
  candidateCode: string
  fullName: string
  gender: 'M' | 'F'
  dateOfBirth: string
  age: number
  phone: string
  province: string
  address: string
  photoUrl?: string
  status: CandidateStatus
  organization: string
  roles: string[]
  requirements: string[]
  isDuplicate?: boolean
  examResult?: ExamResult
  examScore?: number
  // Education
  educationLevel?: string
  schoolName?: string
  major?: string
  graduationYear?: string
  gpa?: string
  // Socioeconomic
  familySize?: number
  monthlyIncome?: string
  occupation?: string
  housingType?: string
  hasDisability?: boolean
  disabilityType?: string
  // Exam & evaluation
  interviewScore?: number
  evaluatedBy?: string
  evaluationDate?: string
  evaluationNotes?: string
  // Home investigation data (from completed home investigation)
  investigationFindings?: string
  investigationRecommendation?: string
  investigationReason?: string
  investigationStatus?: string | null
  investigationObservations?: string
  investigationSubmittedAt?: string | null
  investigationApprovedAt?: string | null
  investigationRejectedAt?: string | null
  investigationFamilySize?: number | null
  investigationMonthlyIncome?: number | null
  investigationOccupation?: string | null
  investigationHousingType?: string | null
  investigationDisability?: string | null
  // Education fields from home investigation
  investigationEducationLevel?: string | null
  investigationSchoolName?: string | null
  investigationMajor?: string | null
  investigationGraduationYear?: string | null
  investigationRanking?: string | null
}

export const statusConfigs: Record<CandidateStatus, { label: string; bg: string; text: string; border: string }> = {
  registered: { label: 'Registered', bg: '#DBEAFE', text: '#1E40AF', border: '#BFDBFE' },
  exam_done: { label: 'Exam Passed', bg: '#BFDBFE', text: '#1D4ED8', border: '#93C5FD' },
  exam_fail: { label: 'Exam Fail', bg: '#FEE2E2', text: '#DC2626', border: '#FECACA' },
  absent: { label: 'Absent', bg: '#F1F5F9', text: '#6B7280', border: '#E5E7EB' },
  investigating: { label: 'Investigating', bg: '#F3E8FF', text: '#6B21A8', border: '#E9D5FF' },
  investigated: { label: 'Investigated', bg: '#E0E7FF', text: '#3730A3', border: '#C7D2FE' },
  assessed: { label: 'Assessed', bg: '#CCFBF1', text: '#115E59', border: '#99F6E4' },
  approved: { label: 'Approved', bg: '#D1FAE5', text: '#065F46', border: '#A7F3D0' },
  rejected: { label: 'Rejected', bg: '#FEE2E2', text: '#991B1B', border: '#FECACA' },
  on_hold: { label: 'On Hold', bg: '#F1F5F9', text: '#334155', border: '#E2E8F0' },
  interest_passed: { label: 'Interest Passed', bg: '#D1FAE5', text: '#065F46', border: '#A7F3D0' },
  interest_fail: { label: 'Interest Fail', bg: '#FEE2E2', text: '#991B1B', border: '#FECACA' },
  pass_interest: { label: 'Pass Interest', bg: '#D1FAE5', text: '#065F46', border: '#A7F3D0' },
  fail_interest: { label: 'Fail Interest', bg: '#FEE2E2', text: '#991B1B', border: '#FECACA' },
  selected: { label: 'Selected', bg: '#D1FAE5', text: '#065F46', border: '#34D399' },
  not_selected: { label: 'Not Selected', bg: '#FEE2E2', text: '#991B1B', border: '#FCA5A5' },
}

export function formatDate(dateStr: string): string {
  if (!dateStr) return ''
  const date = new Date(dateStr)
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })
}
