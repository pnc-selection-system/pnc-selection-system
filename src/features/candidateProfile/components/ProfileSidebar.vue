<script setup lang="ts">
import { ref, computed } from 'vue'
import type { Candidate } from '../types/index'
import { statusConfigs } from '../types/index'

const props = defineProps<{
  candidate: Candidate
}>()

const emit = defineEmits<{
  (e: 'updatePhoto', photoUrl: string): void
  (e: 'savePhoto'): void
}>()

const fileInputRef = ref<HTMLInputElement | null>(null)
const photoPreview = ref<string | null>(null)
const isSaving = ref(false)
const hasUnsavedPhoto = ref(false)

const statusConfig = computed(() => statusConfigs[props.candidate.status])

function triggerFileInput() {
  fileInputRef.value?.click()
}

function handlePhotoUpload(event: Event) {
  const input = event.target as HTMLInputElement
  if (input.files && input.files.length > 0) {
    const file = input.files[0]
    if (!file || !file.type.startsWith('image/')) return

    const reader = new FileReader()
    reader.onload = (e) => {
      const url = e.target?.result as string
      photoPreview.value = url
      hasUnsavedPhoto.value = true
      emit('updatePhoto', url)
    }
    reader.readAsDataURL(file)
  }
}

async function handleSavePhoto() {
  if (!hasUnsavedPhoto.value || isSaving.value) return
  isSaving.value = true
  emit('savePhoto')
}

function markPhotoSaved() {
  hasUnsavedPhoto.value = false
  isSaving.value = false
}

defineExpose({
  markPhotoSaved,
})
</script>

<template>
  <div class="w-[280px] flex-shrink-0 rounded border border-slate-200 bg-white p-6">
    <!-- Photo -->
    <div class="flex justify-center mb-4">
      <input
        ref="fileInputRef"
        type="file"
        accept="image/*"
        class="hidden"
        @change="handlePhotoUpload"
      />
      <div
        class="group relative flex h-[180px] w-[180px] cursor-pointer items-center justify-center overflow-hidden rounded border-2 border-dashed border-slate-200 bg-slate-50 transition-colors hover:border-blue-400 hover:bg-blue-50/50"
        @click="triggerFileInput"
      >
        <img
          v-if="photoPreview || candidate.photoUrl"
          :src="photoPreview || candidate.photoUrl"
          :alt="candidate.fullName"
          class="h-full w-full object-cover"
        />
        <template v-else>
          <div class="flex flex-col items-center gap-1">
            <svg class="h-10 w-10 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
            <span class="text-xs font-medium text-slate-400">PHOTO</span>
          </div>
        </template>
        <!-- Hover overlay -->
        <div class="absolute inset-0 grid place-items-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
          <div class="flex flex-col items-center gap-1 text-white">
            <svg class="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <span class="text-xs font-medium">Upload photo</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Name & Details -->
    <div class="text-center">
      <h2 class="text-lg font-semibold text-slate-900">{{ candidate.fullName }}</h2>
      <p class="mt-1 text-sm text-slate-500">
        {{ candidate.gender }} · {{ candidate.age }} · {{ candidate.province }}
      </p>
    </div>

    <!-- Divider -->
    <div class="my-4 border-t border-slate-200"></div>

    <!-- Status Badge -->
    <div class="text-center">
      <span
        class="inline-flex items-center rounded-md px-3 py-1 text-xs font-semibold ring-1 ring-inset"
        :style="{
          backgroundColor: statusConfig.bg,
          color: statusConfig.text,
          '--tw-ring-color': statusConfig.border,
        }"
      >
        {{ statusConfig.label }}
      </span>
      <p class="mt-2 text-sm text-slate-600">{{ candidate.organization }}</p>
    </div>

    <!-- Save Photo Button -->
    <button
      v-if="hasUnsavedPhoto"
      class="mt-4 flex w-full items-center justify-center gap-2 rounded-md bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-blue-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
      :disabled="isSaving"
      @click="handleSavePhoto"
    >
      <svg v-if="isSaving" class="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
        <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
        <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
      </svg>
      <svg v-else class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
      </svg>
      {{ isSaving ? 'Saving…' : 'Save Photo' }}
    </button>

  </div>
</template>
