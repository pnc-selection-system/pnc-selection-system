<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import type { Candidate } from '../types/index'
import { useCandidateProfile } from '../service/service'
import { clearProfileCache, getCachedCandidateProfile } from '@/composables/useRoutePrefetch'
import ProfileSidebar from '../components/ProfileSidebar.vue'
import PersonalTab from '../components/PersonalTab.vue'
import EducationTab from '../components/EducationTab.vue'
import SocioeconomicTab from '../components/SocioeconomicTab.vue'
import StatusHistoryTab from '../components/StatusHistoryTab.vue'
import ExamEvaluationTab from '../components/ExamEvaluationTab.vue'
import LoadingSpinner from '@/components/ui/LoadingSpinner.vue'

const route = useRoute()
const { getCandidateById, updateCandidatePhoto } = useCandidateProfile()

const activeTab = ref('personal')
const candidate = ref<Candidate | null>(null)
const loading = ref(true)
const uploadMsg = ref('')
const uploadMsgType = ref<'success' | 'error'>('success')
const pendingPhoto = ref<string | null>(null)
const sidebarRef = ref<InstanceType<typeof ProfileSidebar> | null>(null)

const tabs = [
  { key: 'personal', label: 'Personal' },
  { key: 'education', label: 'Education' },
  { key: 'socioeconomic', label: 'Socioeconomic' },
  { key: 'status-history', label: 'Status history' },
  { key: 'exam-evaluation', label: 'Exam & evaluation' },
]

const candidateId = computed(() => route.params.id as string)

// localStorage key for caching photo across refreshes
const PHOTO_CACHE_PREFIX = 'candidate_photo_'

function photoCacheKey(id: string) {
  return PHOTO_CACHE_PREFIX + id
}

function loadPhotoFromCache(id: string): string | null {
  try {
    return localStorage.getItem(photoCacheKey(id))
  } catch {
    return null
  }
}

function savePhotoToCache(id: string, url: string) {
  try {
    localStorage.setItem(photoCacheKey(id), url)
    // Verify it was saved
    const saved = localStorage.getItem(photoCacheKey(id))
    console.log('[PhotoCache] Saved:', saved ? saved.substring(0, 50) + '...' : 'FAILED', 'Length:', saved?.length || 0)
  } catch (e: any) {
    console.error('[PhotoCache] localStorage save failed:', e?.message || e)
  }
}

/**
 * Compress an image data URL to a smaller size for localStorage caching.
 * Resizes to max 200px width and converts to JPEG at 60% quality.
 */
function compressImage(dataUrl: string, maxWidth = 200, quality = 0.6): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      const canvas = document.createElement('canvas')
      const scale = Math.min(1, maxWidth / img.width)
      canvas.width = Math.round(img.width * scale)
      canvas.height = Math.round(img.height * scale)
      const ctx = canvas.getContext('2d')
      if (!ctx) { resolve(dataUrl); return }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      resolve(canvas.toDataURL('image/jpeg', quality))
    }
    img.onerror = () => resolve(dataUrl)
    img.src = dataUrl
  })
}

async function loadCandidate() {
  // Route's beforeEnter already pre-fetched and cached the data (or null on error)
  // No loading state needed — we render immediately
  const cached = getCachedCandidateProfile(candidateId.value)
  if (cached != null) {
    candidate.value = cached
    // Restore locally-cached photo if server doesn't have one, or current one is a cached data URL
    if (!cached.photoUrl || cached.photoUrl.startsWith('data:')) {
      const cachedPhoto = loadPhotoFromCache(candidateId.value)
      if (cachedPhoto) {
        candidate.value = { ...cached, photoUrl: cachedPhoto }
      }
    }
    loading.value = false
    return
  }

  // Fallback for direct URL navigation (cache miss)
  loading.value = true
  const apiData = await getCandidateById(candidateId.value)
  if (apiData) {
    // Restore locally-cached photo if server doesn't have one
    if (!apiData.photoUrl) {
      const cachedPhoto = loadPhotoFromCache(candidateId.value)
      if (cachedPhoto) {
        apiData.photoUrl = cachedPhoto
      }
    }
    candidate.value = apiData
  }
  loading.value = false
}

watch(candidateId, () => {
  activeTab.value = 'personal'
  uploadMsg.value = ''
  loadCandidate()
}, { immediate: true })

async function handlePhotoUpdate(photoUrl: string) {
  // Just update the preview locally — don't upload yet
  pendingPhoto.value = photoUrl
  if (candidate.value) {
    candidate.value = { ...candidate.value, photoUrl }
  }
}

async function handleSavePhoto() {
  if (!candidate.value || !pendingPhoto.value) return
  uploadMsg.value = ''
  
  // Compress and save to localStorage so it persists across refreshes
  const compressed = await compressImage(pendingPhoto.value)
  savePhotoToCache(candidate.value.id, compressed)
  
  // Upload to server
  updateCandidatePhoto(candidate.value.id, compressed)
    .then(serverUrl => {
      if (serverUrl) {
        savePhotoToCache(candidate.value.id, serverUrl)
        clearProfileCache(candidate.value.id)
        candidate.value = { ...candidate.value, photoUrl: serverUrl }
        uploadMsg.value = 'Photo saved to server! ✓'
        uploadMsgType.value = 'success'
        pendingPhoto.value = null
      } else {
        // Server upload failed — keep local cache as fallback
        uploadMsg.value = 'Photo saved locally ✓ (server unavailable)'
        uploadMsgType.value = 'error'
      }
    })
    .catch(() => {
      uploadMsg.value = 'Failed to save photo. Please try again.'
      uploadMsgType.value = 'error'
    })
    .finally(() => {
      // Notify sidebar that save is complete (reset button state)
      sidebarRef.value?.markPhotoSaved()
    })
}
</script>

<template>
  <div class="min-h-screen bg-slate-100 px-4 py-4 sm:px-6 lg:px-8">
    <div class="mx-auto max-w-[1200px] py-4">
      <div class="mb-3">
        <div class="flex items-center gap-3">
          <h1 class="text-2xl font-semibold text-slate-900">
            {{ candidate?.fullName ?? 'Candidate Profile' }}
          </h1>
          <span class="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 ring-1 ring-inset ring-slate-300">
            ID: {{ candidate?.studentId ?? '—' }}
          </span>
        </div>
      </div>

      <!-- Loading State -->
      <div v-if="loading" class="flex justify-center py-20">
        <LoadingSpinner />
      </div>

      <!-- Main Content -->
      <div v-else-if="candidate" class="flex justify-center gap-6">
        <!-- Upload notification (inside candidate block so both show) -->
        <div v-if="uploadMsg" class="fixed bottom-4 right-4 z-50 max-w-sm rounded-lg border px-4 py-3 text-sm shadow-lg" :class="uploadMsgType === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-amber-200 bg-amber-50 text-amber-800'">
          <div class="flex items-start gap-2">
            <svg v-if="uploadMsgType === 'success'" class="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <svg v-else class="mt-0.5 h-4 w-4 flex-shrink-0 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
            <span>{{ uploadMsg }}</span>
            <button class="ml-auto opacity-60 hover:opacity-100" @click="uploadMsg = ''">✕</button>
          </div>
        </div>
        <!-- Sidebar -->
        <ProfileSidebar ref="sidebarRef" :candidate="candidate" @update-photo="handlePhotoUpdate" @save-photo="handleSavePhoto" />

        <!-- Right Content - Tabs -->
        <div class="flex-1 rounded border border-slate-200 bg-white">
          <!-- Tab Navigation -->
          <div class="border-b border-slate-200">
            <nav class="flex px-6">
              <button
                v-for="tab in tabs"
                :key="tab.key"
                :class="[
                  'relative px-4 py-3.5 text-sm font-medium transition-colors',
                  activeTab === tab.key
                    ? 'text-blue-600'
                    : 'text-slate-500 hover:text-slate-700',
                ]"
                @click="activeTab = tab.key"
              >
                {{ tab.label }}
                <div
                  v-if="activeTab === tab.key"
                  class="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600"
                />
              </button>
            </nav>
          </div>

          <!-- Tab Content -->
          <div class="p-6">
            <PersonalTab v-if="activeTab === 'personal'" :candidate="candidate" />
            <EducationTab v-if="activeTab === 'education'" :candidate="candidate" />
            <SocioeconomicTab v-if="activeTab === 'socioeconomic'" :candidate="candidate" />
            <StatusHistoryTab v-if="activeTab === 'status-history'" :candidate="candidate" />
            <ExamEvaluationTab v-if="activeTab === 'exam-evaluation'" :candidate="candidate" />
          </div>
        </div>
      </div>

      <!-- Candidate Not Found -->
      <div v-else class="flex justify-center py-20">
        <div class="text-center">
          <svg class="mx-auto h-16 w-16 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
          </svg>
          <h3 class="mt-4 text-lg font-semibold text-slate-700">Candidate not found</h3>
          <p class="mt-1 text-sm text-slate-500">The candidate you're looking for doesn't exist or has been removed.</p>
        </div>
      </div>
    </div>
  </div>
</template>
