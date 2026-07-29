<script setup lang="ts">
import { ref, watch } from 'vue'
import { fetchDistricts } from '../service/service'
import type { LocationOption } from '../types/filter'

const props = defineProps<{
  provinceId: number | null
  districtId: number | null
  provinces: LocationOption[]
}>()

const emit = defineEmits<{
  'update:provinceId': [value: number | null]
  'update:districtId': [value: number | null]
}>()

const districtList = ref<LocationOption[]>([])
const isLoadingDistricts = ref(false)

// Use local refs with v-model so the native <select> updates IMMEDIATELY
// when the user clicks an option — avoids the "click but selection reverts"
// issue caused by Vue resetting the DOM value before the prop chain completes.
const localProvinceId = ref<number | null>(props.provinceId)
const localDistrictId = ref<number | null>(props.districtId)

// Sync local refs from parent props
watch(() => props.provinceId, (id) => { localProvinceId.value = id })
watch(() => props.districtId, (id) => { localDistrictId.value = id })

// Watch localProvinceId to load districts and emit to parent
watch(localProvinceId, async (id, oldId) => {
  // Skip on initial mount ONLY when no province is pre-selected
  // (e.g. when creating a new session). For editing, load districts.
  if (oldId === undefined && id === null) return

  // Load districts for the selected province
  if (id) {
    isLoadingDistricts.value = true
    districtList.value = []
    try {
      districtList.value = await fetchDistricts(id)
    } catch (e) {
      console.error('Failed to load districts:', e)
    } finally {
      isLoadingDistricts.value = false
    }
  } else {
    districtList.value = []
  }

  // Reset district when province changes
  localDistrictId.value = null
  emit('update:districtId', null)
  emit('update:provinceId', id)
}, { immediate: true })

watch(localDistrictId, (id, oldId) => {
  if (oldId === undefined) return
  emit('update:districtId', id)
})
</script>

<template>
  <div class="grid grid-cols-2 gap-4">
    <!-- PROVINCE (uses local v-model for instant click response) -->
    <div class="space-y-1.5">
      <label class="text-[0.6rem] font-semibold uppercase tracking-wider text-slate-400">
        PROVINCE
      </label>
      <select
        v-model="localProvinceId"
        class="w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
      >
        <option :value="null" disabled>Select Province</option>
        <option v-for="p in provinces" :key="p.id" :value="p.id">
          {{ p.name }}
        </option>
      </select>
    </div>

    <!-- DISTRICT (uses local v-model for instant click response) -->
    <div class="space-y-1.5">
      <label class="text-[0.6rem] font-semibold uppercase tracking-wider text-slate-400">
        DISTRICT
      </label>
      <select
        v-model="localDistrictId"
        :disabled="!localProvinceId || isLoadingDistricts"
        class="w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
      >
        <option :value="null" disabled>
          <template v-if="isLoadingDistricts">Loading districts…</template>
          <template v-else-if="localProvinceId">Select District</template>
          <template v-else>Select province first</template>
        </option>
        <option v-for="d in districtList" :key="d.id" :value="d.id">
          {{ d.name }}
        </option>
      </select>
    </div>
  </div>
</template>
