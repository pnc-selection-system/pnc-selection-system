<script setup lang="ts">
import { ref, watch, computed } from 'vue'
import type { ConsolidatedProfile } from '../types/candidate'

const props = defineProps<{
  profile: ConsolidatedProfile
  reqTag?: string
}>()

const photoError = ref(false)

// Reset error state when switching to a different candidate's photo
watch(() => props.profile.photoUrl, () => {
  photoError.value = false
})

/** Extract initials from candidate name (up to 2 characters) */
const initials = computed(() => {
  const name = props.profile.candidateName || ''
  const parts = name.trim().split(/\s+/)
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
  }
  return name.charAt(0).toUpperCase() || '?'
})

/** Generate a deterministic gradient color based on candidate name */
const avatarGradient = computed(() => {
  const name = props.profile.candidateName || ''
  let hash = 0
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash)
  }
  const gradients = [
    'from-blue-500 to-blue-600',
    'from-emerald-500 to-teal-600',
    'from-violet-500 to-purple-600',
    'from-amber-500 to-orange-600',
    'from-rose-500 to-pink-600',
    'from-cyan-500 to-sky-600',
    'from-indigo-500 to-blue-600',
  ]
  return gradients[Math.abs(hash) % gradients.length]
})
</script>

<template>
  <div class="flex items-start justify-between px-6 py-5">
    <h2 class="text-lg font-bold text-slate-800">
      Consolidated profile · {{ profile.candidateName }}
    </h2>
    <span v-if="reqTag" class="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] text-slate-500">
      {{ reqTag }}
    </span>
  </div>

  <div class="flex flex-wrap items-start gap-4 px-6 pb-5">
    <!-- Candidate Photo -->
    <div class="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl shadow-sm">
      <!-- Real photo when available -->
      <img
        v-if="profile.photoUrl && !photoError"
        :src="profile.photoUrl"
        :alt="profile.candidateName"
        class="h-full w-full object-cover"
        @error="photoError = true"
      />
      <!-- Initials-based avatar when no photo or load fails -->
      <div
        v-else
        class="flex h-full w-full items-center justify-center bg-gradient-to-br"
        :class="avatarGradient"
      >
        <span class="text-lg font-bold text-white drop-shadow-sm">{{ initials }}</span>
      </div>
    </div>

    <div class="flex flex-1 flex-wrap gap-2.5">
      <div class="rounded border border-slate-200 px-3 py-2 text-sm text-slate-600">
        Exam <span class="font-semibold text-slate-800">{{ profile.examScore }}</span> · #{{ profile.examRank }}
      </div>
      <div class="rounded border border-slate-200 px-3 py-2 text-sm text-slate-600">
        Assessment <span class="font-semibold text-slate-800">{{ profile.assessmentPercent }}%</span>
      </div>
      <div class="rounded border border-slate-200 px-3 py-2 text-sm text-slate-600">
        Investigation
        <span
          class="font-semibold"
          :class="profile.investigationRecommendation === 'Recommended' ? 'text-green-700' : 'text-rose-700'"
        >
          {{ profile.investigationRecommendation }}
        </span>
      </div>
      <div class="rounded border border-slate-200 px-3 py-2 text-sm text-slate-600">
        Need index <span class="font-semibold text-slate-800">{{ profile.needIndex }}</span>
      </div>
    </div>
  </div>
</template>