import api from '@/plugins/axios'
import { getCandidate as apiGetCandidate, updateCandidateStatus as apiUpdateStatus } from '@/features/CandidateList/services/candidateService'
import { fetchProvinces } from '@/features/CandidateList/services/provinceService'
import type { CandidateApiData } from '@/features/CandidateList/types/api'
import type { Candidate, CandidateStatus } from '../types/index'

/**
 * Resolve a relative photo URL to an absolute URL using the API base URL.
 * Data URLs and full URLs (http://, https://) are returned as-is.
 */
function resolvePhotoUrl(url: string | null | undefined): string | undefined {
  if (!url) return undefined
  // Already a data URL or full URL — use as-is
  if (url.startsWith('data:') || url.startsWith('http://') || url.startsWith('https://')) {
    return url
  }
  // Relative path — prepend API base (strip '/api' from the axios baseURL)
  const apiBase = (import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api').replace(/\/api$/, '')
  return `${apiBase}${url.startsWith('/') ? '' : '/'}${url}`
}

/**
 * Cache for province ID to province name lookups
 */
let provinceNameCache: Record<number, string> = {}
let provinceCacheLoaded = false

export async function ensureProvinceCache(): Promise<void> {
  if (provinceCacheLoaded) return
  try {
    const provinces = await fetchProvinces()
    for (const p of provinces) {
      provinceNameCache[p.id] = p.name
    }
    provinceCacheLoaded = true
  } catch {
    // Province names are optional; silently fail
  }
}

/**
 * Map API candidate data to the profile Candidate type
 * Must be exported so the route pre-fetch can cache mapped data, not raw API data
 */
export function apiCandidateToProfileCandidate(api: CandidateApiData): Candidate {
  const statusMap: Record<string, CandidateStatus> = {
    'Registered': 'registered',
    'Exam Passed': 'exam_done',
    'Assessed': 'interest_passed', // backward compat for old data
    'Exam Fail': 'exam_fail',
    'Absent': 'absent',
    'Investigating': 'investigating',
    'Investigated': 'investigated',
    'Interest Assessment Passed': 'interest_passed',
    'Interest Assessment Fail': 'interest_fail',
    'Approved': 'approved',
    'Rejected': 'rejected',
    'On Hold': 'on_hold',
    'Pass Interest': 'pass_interest',
    'Fail Interest': 'fail_interest',
    'Selected': 'selected',
    'Not Selected': 'not_selected',
  }

  function calculateAge(dob: string): number {
    if (!dob) return 0
    const birthDate = new Date(dob)
    const today = new Date()
    let age = today.getFullYear() - birthDate.getFullYear()
    const monthDiff = today.getMonth() - birthDate.getMonth()
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--
    }
    return age
  }

  const inv = api.home_investigation

  return {
    id: String(api.id),
    studentId: api.student_id || `C-${String(api.id).padStart(3, '0')}`,
    candidateCode: `C-${String(api.id).padStart(3, '0')}`,
    fullName: `${api.first_name} ${api.last_name}`,
    gender: api.gender === 'Male' ? 'M' : 'F',
    dateOfBirth: api.dob?.split('T')[0] ?? '',
    age: calculateAge(api.dob),
    phone: api.phone || '',
    photoUrl: resolvePhotoUrl(api.photo_url),
    province: provinceNameCache[api.province_id] || api.province || '',
    address: '',
    status: statusMap[api.status] || 'registered',
    organization: '',
    roles: [],
    requirements: [],
    schoolName: api.school_name || '',
    examResult: api.exam_result ?? null,
    examScore: api.exam_score ?? undefined,
    // Home investigation data
    investigationFindings: inv?.findings || '',
    investigationRecommendation: inv?.recommendation || '',
    investigationReason: inv?.reason || '',
    investigationStatus: inv?.status || null,
    investigationObservations: inv?.observations || '',
    investigationSubmittedAt: inv?.submitted_at || null,
    investigationApprovedAt: inv?.approved_at || null,
    investigationRejectedAt: inv?.rejected_at || null,
    // Socioeconomic fields from home investigation
    investigationFamilySize: inv?.family_size ?? null,
    investigationMonthlyIncome: inv?.monthly_income != null ? Number(inv.monthly_income) : null,
    investigationOccupation: inv?.occupation || null,
    investigationHousingType: inv?.housing_type || null,
    investigationDisability: inv?.disability || null,
    // Education fields from home investigation
    investigationEducationLevel: inv?.education_level || null,
    investigationSchoolName: inv?.school_name || null,
    investigationMajor: inv?.major || null,
    investigationGraduationYear: inv?.graduation_year || null,
    investigationRanking: inv?.ranking || null,
  }
}

export function useCandidateProfile() {
  /**
   * Fetch a candidate by ID from the API
   */
  async function getCandidateById(id: string): Promise<Candidate | null> {
    try {
      const [apiData] = await Promise.all([
        apiGetCandidate(Number(id)),
        ensureProvinceCache(),
      ])
      return apiCandidateToProfileCandidate(apiData)
    } catch {
      return null
    }
  }

  /**
   * Update a candidate's status via the API
   */
  async function updateCandidateStatus(id: string, status: CandidateStatus): Promise<void> {
    try {
      await apiUpdateStatus(Number(id), status)
    } catch {
      // Error handled silently — the profile page will show the current state
    }
  }

  /**
   * Upload a candidate's profile photo
   */
  async function updateCandidatePhoto(id: string, photoDataUrl: string): Promise<string | null> {
    try {
      // Convert base64 data URL to a Blob/File
      const response = await fetch(photoDataUrl)
      const blob = await response.blob()
      const file = new File([blob], `candidate-${id}-photo.${blob.type.split('/')[1] || 'jpg'}`, { type: blob.type })

      const formData = new FormData()
      formData.append('photo', file)

      // IMPORTANT: Don't set Content-Type manually — axios auto-sets it with the
      // required multipart boundary when you pass FormData
      const { data } = await api.post(`/candidates/${id}/photo`, formData)

      const rawUrl = data?.data?.photo_url
      return resolvePhotoUrl(rawUrl) || null
    } catch (err: any) {
      const errMsg = err?.response?.data?.message || err?.response?.statusText || err?.message || 'Unknown error'
      console.error('[PhotoUpload] Failed to upload photo:', errMsg)
      return null
    }
  }

  return {
    getCandidateById,
    updateCandidateStatus,
    updateCandidatePhoto,
  }
}
