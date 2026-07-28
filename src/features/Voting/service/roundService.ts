import api from '@/plugins/axios'
import type { VotingRound, RoundPayload } from '../types/round'

interface ApiResponse<T> {
  success: boolean
  message: string
  data: T
  meta: null | Record<string, unknown>
}

export async function fetchRounds(campaignId?: number): Promise<VotingRound[]> {
  try {
    const params = campaignId ? { campaign_id: campaignId } : {}
    const { data } = await api.get<ApiResponse<any>>('/voting-rounds', { params })
    const result = data.data
    // Laravel paginated response: { current_page, data: [...], ... }
    return Array.isArray(result) ? result : (result?.data ?? [])
  } catch (error) {
    console.error('Error fetching voting rounds:', error)
    throw error
  }
}

export async function fetchRound(id: number): Promise<VotingRound> {
  const { data } = await api.get<ApiResponse<VotingRound>>(`/voting-rounds/${id}`)
  return data.data
}

export async function createRound(payload: RoundPayload): Promise<VotingRound> {
  const { data } = await api.post<ApiResponse<VotingRound>>('/voting-rounds', payload)
  return data.data
}

export async function updateRound(id: number, payload: Partial<RoundPayload>): Promise<VotingRound> {
  const { data } = await api.put<ApiResponse<VotingRound>>(`/voting-rounds/${id}`, payload)
  return data.data
}

export async function lockRound(id: number): Promise<void> {
  await api.post(`/voting-rounds/${id}/lock`)
}
