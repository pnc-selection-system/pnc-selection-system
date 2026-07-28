export type VotingMethod = 'Majority' | 'Weighted'
export type VotingRoundStatus = 'Open' | 'Closed'

export interface VotingRound {
  id: number
  campaign_id: number
  province_id: number | null
  district_id: number | null
  name: string
  voting_method: VotingMethod
  start_date: string | null
  end_date: string | null
  quorum: number
  pass_threshold: number
  waitlist_cap: number
  total_members: number
  status: VotingRoundStatus
  locked_at: string | null
  campaign?: { id: number; name: string }
  province?: { id: number; name: string }
  district?: { id: number; province_id: number; name: string }
  created_at?: string
  updated_at?: string
}

export interface RoundPayload {
  campaign_id: number
  province_id?: number | null
  district_id?: number | null
  name: string
  voting_method: VotingMethod
  start_date?: string | null
  end_date?: string | null
  quorum?: number
  pass_threshold?: number
  waitlist_cap?: number
  total_members?: number
}

export const statusLabels: Record<VotingRoundStatus, string> = {
  Open: 'Open',
  Closed: 'Closed',
}

export const statusBadges: Record<VotingRoundStatus, { bg: string; text: string; dot: string }> = {
  Open: { bg: '#EFF6FF', text: '#2563EB', dot: '#3B82F6' },
  Closed: { bg: '#F3F4F6', text: '#6B7280', dot: '#9CA3AF' },
}
