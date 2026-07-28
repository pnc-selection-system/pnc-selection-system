import type { ConsolidatedProfile, PageMeta, ShortlistCandidate } from '../types/candidate'
import type { Outcome, Tally, VoteChoice } from '../types/vote'
import api from '@/plugins/axios'
import { getErrorMessage } from '@/utils/error'

const BASE = '/voting-rounds'
let ROUND_ID = ''
let _usingMockData = false

export function setRoundId(id: string) {
  ROUND_ID = id
}

export function getRoundId(): string {
  return ROUND_ID
}

export function isUsingMockData(): boolean {
  return _usingMockData
}

// ── In-memory cache for enriched candidate profiles ────────────────────
// Avoids redundant API calls since the candidates endpoint already returns all profile data
let candidateProfiles: Record<string, any> = {}

// ── Mock fallback data (only candidates who passed assessment + investigation) ─
// Used when the backend API is unreachable.
const mockRounds: RoundInfo[] = [
  { id: '1', name: 'Selection Round 1', status: 'Open', start_date: '2026-07-01', end_date: '2026-07-31' },
  { id: '2', name: 'Selection Round 2', status: 'Scheduled', start_date: '2026-08-01', end_date: '2026-08-15' },
  { id: '3', name: 'Selection Round 3', status: 'Closed', start_date: '2026-06-01', end_date: '2026-06-15' },
]

const mockCandidates: ShortlistCandidate[] = [
  { id: '101', name: 'Sokha Nhem', votesCast: 5, totalVoters: 7, assessmentPassed: true, investigationRecommendation: 'Recommend' },
  { id: '102', name: 'Dara Kunthea', votesCast: 7, totalVoters: 7, assessmentPassed: true, investigationRecommendation: 'Recommend' },
  { id: '103', name: 'Rithy Serey', votesCast: 3, totalVoters: 7, assessmentPassed: true, investigationRecommendation: 'Recommend' },
  { id: '104', name: 'Vannak Phalla', votesCast: 4, totalVoters: 7, assessmentPassed: true, investigationRecommendation: 'Recommend' },
  { id: '105', name: 'Borey Raksmey', votesCast: 6, totalVoters: 7, assessmentPassed: true, investigationRecommendation: 'Recommend' },
]

const mockProfiles: Record<string, ConsolidatedProfile> = {
  '101': {
    candidateId: '101', candidateName: 'Sokha Nhem',
    examScore: 71.5, examRank: 142, assessmentPercent: 81,
    investigationRecommendation: 'Recommended', needIndex: 'High',
    storyNotes: 'Sokha grew up in a farming household in Kampong Thom province. First in family to finish upper secondary school. Home visit confirmed strong family support but limited study space and unreliable electricity.',
  },
  '102': {
    candidateId: '102', candidateName: 'Dara Kunthea',
    examScore: 84.2, examRank: 38, assessmentPercent: 90,
    investigationRecommendation: 'Recommended', needIndex: 'Medium',
    storyNotes: 'Consistently top of class at Preah Sisowath High School. Interested in a teaching career. Investigation found stable home environment with both parents employed.',
  },
  '103': {
    candidateId: '103', candidateName: 'Rithy Serey',
    examScore: 66.0, examRank: 210, assessmentPercent: 58,
    investigationRecommendation: 'Recommended', needIndex: 'High',
    storyNotes: 'From rural Battambang province. Interest assessment showed strong motivation despite modest academic scores. Home investigation recommended support due to family economic hardship.',
  },
  '104': {
    candidateId: '104', candidateName: 'Vannak Phalla',
    examScore: 78.8, examRank: 95, assessmentPercent: 85,
    investigationRecommendation: 'Recommended', needIndex: 'Medium',
    storyNotes: 'Vannak volunteers at a local NGO and wants to study social work. Investigation confirmed good character references from community leaders.',
  },
  '105': {
    candidateId: '105', candidateName: 'Borey Raksmey',
    examScore: 91.0, examRank: 12, assessmentPercent: 94,
    investigationRecommendation: 'Recommended', needIndex: 'Low',
    storyNotes: 'Top performer in the province. Family has stable income but limited higher education opportunities locally. Highly recommended by both assessment and investigation teams.',
  },
}

const mockTallies: Record<string, Tally> = {
  '101': { approve: 5, reject: 1, abstain: 1 },
  '102': { approve: 7, reject: 0, abstain: 0 },
  '103': { approve: 2, reject: 1, abstain: 0 },
  '104': { approve: 4, reject: 2, abstain: 1 },
  '105': { approve: 6, reject: 0, abstain: 1 },
}

const mockOutcomes: Record<string, Outcome> = {
  '101': 'Selected',
  '102': 'Selected',
  '103': 'Pending',
  '104': 'Pending',
  '105': 'Selected',
}

const mockMyVotes: Record<string, VoteChoice> = {}

function delay<T>(value: T, ms = 300): Promise<T> {
  return new Promise((r) => setTimeout(() => r(value), ms))
}

// ── Rounds ──────────────────────────────────────────────────────────────────

export interface RoundInfo {
  id: string
  name: string
  status?: string
  start_date?: string | null
  end_date?: string | null
}

export async function fetchRounds(): Promise<RoundInfo[]> {
  try {
    const { data } = await api.get(`${BASE}`)
    const rounds: any[] = data.data?.data ?? []
    _usingMockData = false
    return rounds.map((r: any) => ({
      id: String(r.id),
      name: r.name ?? `Round ${r.id}`,
      status: r.status,
      start_date: r.start_date ?? null,
      end_date: r.end_date ?? null,
    }))
  } catch {
    return delay(structuredClone(mockRounds))
  }

  return []
}

// ── Page meta ───────────────────────────────────────────────────────────────

export async function fetchPageMeta(roundLabel: string): Promise<PageMeta> {
  try {
    const { data } = await api.get(`${BASE}/${ROUND_ID}`)
    const round = data.data
    return {
      breadcrumb: ['Decision', 'Voting & Selection'],
      title: `Voting · ${round.name ?? roundLabel}`,
      roles: ['Committee members', 'Manager'],
      reqRange: ['FR-VT-1', 'FR-VT-8'],
    }
  } catch {
    return {
      breadcrumb: ['Decision', 'Voting & Selection'],
      title: `Voting · ${roundLabel}`,
      roles: ['Committee members', 'Manager'],
      reqRange: ['FR-VT-1', 'FR-VT-8'],
    }
  }
}

// ── Shortlist ───────────────────────────────────────────────────────────────
// Returns investigated candidates with full enriched profiles from the backend.
// The backend already returns assessment scores, investigation summaries, etc.
export async function fetchShortlist(): Promise<ShortlistCandidate[]> {
  try {
    const { data } = await api.get(`${BASE}/${ROUND_ID}/candidates`)
    const rawCandidates: any[] = data.data ?? []
    _usingMockData = false

    // Cache full candidate data for instant profile lookup
    candidateProfiles = {}
    rawCandidates.forEach((c: any) => {
      candidateProfiles[String(c.id)] = c
    })

    return rawCandidates.map((c: any) => ({
      id: String(c.id),
      name: `${c.first_name ?? ''} ${c.last_name ?? ''}`.trim(),
      votesCast: c.my_vote ? 1 : 0,
      totalVoters: c.total_members ?? 7,
      assessmentPassed: c.assessment_passed === true,
      investigationRecommendation: c.investigation_recommendation,
      // Enriched profile data
      examScore: c.exam_score,
      examRank: c.exam_rank,
      assessmentPercent: c.assessment_percent,
      investigationSummary: c.investigation_summary,
      province: c.province,
      ngo: c.ngo,
      gender: c.gender,
      phone: c.phone,
      schoolName: c.school_name,
      status: c.status,
      myVote: c.my_vote ?? null,
    }))
  } catch (err: any) {
    const errMsg = err?.response?.data?.message || err?.response?.statusText || err?.message || 'Unknown error'
    const statusCode = err?.response?.status ? `(HTTP ${err.response.status})` : ''
    console.warn('[Voting] API unavailable, using mock data:', errMsg, statusCode, err?.response?.data)
    _usingMockData = true
    throw new Error(`API Error ${statusCode}: ${errMsg}`)
  }
}

// ── Consolidated profile ────────────────────────────────────────────────────
// Uses cached data from fetchShortlist() — no extra API call needed!
export async function fetchConsolidatedProfile(candidateId: string): Promise<ConsolidatedProfile> {
  // Try cache first (populated by fetchShortlist)
  const cached = candidateProfiles[candidateId]
  if (cached) {
    return {
      candidateId: String(cached.id),
      candidateName: `${cached.first_name ?? ''} ${cached.last_name ?? ''}`.trim(),
      examScore: cached.exam_score ?? 0,
      examRank: cached.exam_rank ?? 0,
      assessmentPercent: cached.assessment_percent ?? 0,
      investigationRecommendation: cached.investigation_recommendation === 'Recommend' ? 'Recommended' : 'Not recommended',
      needIndex: 'Medium',
      storyNotes: cached.investigation_summary ?? 'No notes available.',
    }
  }

  // Fallback: try fetching just this candidate from the API
  try {
    const { data } = await api.get(`${BASE}/${ROUND_ID}/candidates`)
    const candidates: any[] = data.data ?? []
    const c = candidates.find((x: any) => String(x.id) === candidateId)
    if (c) {
      _usingMockData = false
      candidateProfiles[candidateId] = c
      return {
        candidateId: String(c.id),
        candidateName: `${c.first_name ?? ''} ${c.last_name ?? ''}`.trim(),
        examScore: c.exam_score ?? 0,
        examRank: c.exam_rank ?? 0,
        assessmentPercent: c.assessment_percent ?? 0,
        investigationRecommendation: c.investigation_recommendation === 'Recommend' ? 'Recommended' : 'Not recommended',
        needIndex: 'Medium',
        storyNotes: c.investigation_summary ?? 'No notes available.',
      }
    }
  } catch {
    // API failed, use mock
  }
  return delay(
    mockProfiles[candidateId] ?? {
      candidateId, candidateName: 'Unknown',
      examScore: 0, examRank: 0, assessmentPercent: 0,
      investigationRecommendation: 'Recommended', needIndex: 'Medium',
      storyNotes: 'Profile not available.',
    },
  )
}

// ── Tally ───────────────────────────────────────────────────────────────────

export async function fetchTally(candidateId: string): Promise<Tally> {
  try {
    const { data } = await api.get(`${BASE}/${ROUND_ID}/tally`)
    const candidates: any[] = data.data?.candidates ?? []
    const entry = candidates.find((x: any) => String(x.candidate_id) === candidateId)
    if (entry) {
      _usingMockData = false
      return {
        approve: entry.approve ?? 0,
        reject: entry.reject ?? 0,
        abstain: entry.abstain ?? 0,
      }
    }
  } catch {
    // API failed, use mock
  }
  return delay(mockTallies[candidateId] ?? { approve: 0, reject: 0, abstain: 0 })
}

// ── Outcome ─────────────────────────────────────────────────────────────────

export async function fetchOutcome(candidateId: string): Promise<Outcome> {
  try {
    const { data } = await api.get(`${BASE}/${ROUND_ID}/results`)
    const r = data.data
    if (r?.selected?.some((x: any) => String(x.id) === candidateId)) return 'Selected'
    if (r?.waitlisted?.some((x: any) => String(x.id) === candidateId)) return 'Waitlisted'
    if (r?.not_selected?.some((x: any) => String(x.id) === candidateId)) return 'Not selected'
    return 'Pending'
  } catch {
    return (mockOutcomes[candidateId] as Outcome) ?? 'Pending'
  }
}

// ── Cast vote ───────────────────────────────────────────────────────────────

export async function castVote(candidateId: string, choice: VoteChoice, comment: string): Promise<Tally> {
  try {
    const { data } = await api.post(`${BASE}/${ROUND_ID}/candidates/${candidateId}/vote`, {
      decision: choice,
      comment,
    })
    const tally = data.data?.tally
    if (tally) {
      _usingMockData = false
      return { approve: tally.approve ?? 0, reject: tally.reject ?? 0, abstain: tally.abstain ?? 0 }
    }
  } catch {
    // API failed, update mock
  }
  // Update mock tally locally
  const current = mockTallies[candidateId] ?? { approve: 0, reject: 0, abstain: 0 }
  const key = choice.toLowerCase() as keyof Tally
  const updated = { ...current, [key]: current[key] + 1 }
  mockTallies[candidateId] = updated
  mockMyVotes[candidateId] = choice
  return delay(updated)
}

// ── Lock round ──────────────────────────────────────────────────────────────

export async function lockRound(): Promise<void> {
  try {
    await api.post(`${BASE}/${ROUND_ID}/lock`)
    _usingMockData = false
  } catch (err: any) {
    const errMsg = err?.response?.data?.message || err?.response?.statusText || err?.message || 'Unknown error'
    console.warn('[Voting] Lock API failed:', errMsg)
    await delay(undefined)
  }
}

// ── My votes ────────────────────────────────────────────────────────────────

export async function fetchMyVotes(): Promise<Record<string, VoteChoice>> {
  try {
    const { data } = await api.get(`${BASE}/${ROUND_ID}/my-votes`)
    const votes = data.data ?? {}
    const mapped: Record<string, VoteChoice> = {}
    for (const [cid, vote] of Object.entries(votes) as [string, any][]) {
      mapped[cid] = vote.decision as VoteChoice
    }
    _usingMockData = false
    return mapped
  } catch {
    return delay(structuredClone(mockMyVotes))
  }
}
