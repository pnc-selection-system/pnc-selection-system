<script setup lang="ts">
import { reactive, watch } from 'vue'
import type { Candidate } from '../types/index'
import BaseInput from '@/components/base/BaseInput.vue'

const props = defineProps<{
  candidate: Candidate
}>()

const editData = reactive({
  educationLevel: '',
  schoolName: '',
  major: '',
  graduationYear: '',
  ranking: '',
})

watch(
  () => props.candidate,
  (c) => {
    if (c) {
      // Prefer general candidate data, fall back to home investigation data
      editData.educationLevel = c.educationLevel || c.investigationEducationLevel || ''
      editData.schoolName = c.schoolName || c.investigationSchoolName || ''
      editData.major = c.major || c.investigationMajor || ''
      editData.graduationYear = c.graduationYear || c.investigationGraduationYear || ''
      editData.ranking = c.investigationRanking || ''
    }
  },
  { immediate: true }
)
</script>

<template>
  <div class="space-y-6">
    <!-- Education Level & School Name -->
    <div class="grid grid-cols-1 gap-6 md:grid-cols-2">
      <div>
        <label class="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">EDUCATION LEVEL</label>
        <select
          v-model="editData.educationLevel"
          class="w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-700 outline-none transition-all duration-200 hover:border-slate-300 focus:border-blue-300 focus:shadow-[0_0_0_3px_rgba(59,130,246,0.1)]"
        >
          <option value="">Select education level...</option>
          <option value="High School">High School</option>
          <option value="Associate Degree">Associate Degree</option>
          <option value="Bachelor Degree">Bachelor Degree</option>
          <option value="Master Degree">Master Degree</option>
          <option value="Doctorate">Doctorate</option>
          <option value="Vocational Training">Vocational Training</option>
          <option value="Other">Other</option>
        </select>
      </div>
      <BaseInput
        v-model="editData.schoolName"
        label="SCHOOL NAME"
        placeholder="Passerelles Numeriques Cambodia"
      />
    </div>

    <!-- Major & Graduation Year -->
    <div class="grid grid-cols-1 gap-6 md:grid-cols-2">
      <div>
        <label class="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">MAJOR</label>
        <select
          v-model="editData.major"
          class="w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-700 outline-none transition-all duration-200 hover:border-slate-300 focus:border-blue-300 focus:shadow-[0_0_0_3px_rgba(59,130,246,0.1)]"
        >
          <option value="">Select major...</option>
          <option value="Science">Science</option>
          <option value="Society">Society</option>
        </select>
      </div>
      <BaseInput
        v-model="editData.graduationYear"
        label="GRADUATION YEAR"
        placeholder="YYYY"
      />
    </div>

    <!-- Ranking -->
    <div>
      <label class="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">RANKING</label>
      <select
        v-model="editData.ranking"
        class="w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-700 outline-none transition-all duration-200 hover:border-slate-300 focus:border-blue-300 focus:shadow-[0_0_0_3px_rgba(59,130,246,0.1)]"
      >
        <option value="">Select ranking...</option>
        <option value="A">A</option>
        <option value="B">B</option>
        <option value="C">C</option>
        <option value="D">D</option>
        <option value="E">E</option>
        <option value="F">F</option>
      </select>
    </div>
  </div>
</template>
