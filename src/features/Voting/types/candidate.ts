export type InvestigationRecommendation = 'Recommended' | 'Not recommended'
export type NeedIndex = 'Low' | 'Medium' | 'High'

export interface ShortlistCandidate {
  id: string
  name: string
  votesCast: number
  totalVoters: number
  assessmentPassed?: boolean
  investigationRecommendation?: string
  // Enriched profile data (returned by the backend candidates API)
  examScore?: number | null
  examRank?: number | null
  assessmentPercent?: number | null
  investigationSummary?: string
  province?: string
  ngo?: string
  gender?: string
  phone?: string
  schoolName?: string
  status?: string
  myVote?: { decision: string; comment: string; voted_at: string } | null
}

export interface ConsolidatedProfile {
  candidateId: string
  candidateName: string
  photoUrl?: string
  examScore: number
  examRank: number
  assessmentPercent: number
  investigationRecommendation: InvestigationRecommendation
  needIndex: NeedIndex
  storyNotes: string
}

export interface PageMeta {
  breadcrumb: string[]
  title: string
  roles: string[]
  reqRange: [string, string]
}