<script setup lang="ts">
import { computed, ref, watch, onMounted, onUnmounted } from 'vue'
import { searchCandidatesRemote } from '../service/service'
import type { CandidateOption } from '../types/response'

const props = defineProps<{
  modelValue: CandidateOption | null
}>()

const emit = defineEmits<{
  'update:modelValue': [value: CandidateOption | null]
}>()

// ── State ──
const query = ref('')
const results = ref<CandidateOption[]>([])
const loading = ref(false)
const open = ref(false)
const activeIndex = ref(-1)
const showClearBtn = ref(false)
const selected = ref<CandidateOption | null>(props.modelValue)

// ── Refs for DOM interaction ──
const inputRef = ref<HTMLInputElement | null>(null)
const listRef = ref<HTMLDivElement | null>(null)

// ── Derived ──
const hasResults = computed(() => results.value.length > 0)
const resultCount = computed(() => results.value.length)
const isExactMatch = computed(() => {
  if (!query.value.trim() || !selected.value) return false
  const q = query.value.trim().toLowerCase()
  return (
    selected.value.candidateCode.toLowerCase() === q ||
    selected.value.id.toLowerCase() === q
  )
})

// ── Highlight matched text ──
function highlightText(text: string, search: string): string {
  if (!search.trim() || !text) return text
  const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const regex = new RegExp(`(${escaped})`, 'gi')
  return text.replace(regex, '<mark class="bg-amber-200 text-amber-900 rounded px-0.5">$1</mark>')
}

// ── Remote search ──
let searchTimer: ReturnType<typeof setTimeout> | null = null
let searchSeq = 0

async function doSearch() {
  const q = query.value.trim()
  if (q.length < 3) {
    results.value = []
    loading.value = false
    return
  }
  const seq = ++searchSeq
  loading.value = true
  try {
    const data = await searchCandidatesRemote(q)
    if (seq !== searchSeq) return
    results.value = data
    activeIndex.value = -1
    if (data.length > 0) open.value = true
  } catch {
    if (seq === searchSeq) results.value = []
  } finally {
    if (seq === searchSeq) loading.value = false
  }
}

function triggerSearch() {
  if (searchTimer) clearTimeout(searchTimer)
  if (query.value.trim().length < 3) {
    results.value = []
    showClearBtn.value = query.value.length > 0
    return
  }
  showClearBtn.value = true
  searchTimer = setTimeout(doSearch, 350)
}

// ── Select ──
function select(candidate: CandidateOption) {
  selected.value = candidate
  query.value = candidate.candidateCode
  open.value = false
  showClearBtn.value = false
  emit('update:modelValue', candidate)
}

function clearSelection() {
  selected.value = null
  query.value = ''
  results.value = []
  open.value = false
  showClearBtn.value = false
  activeIndex.value = -1
  emit('update:modelValue', null)
  inputRef.value?.focus()
}

// ── Keyboard navigation ──
function onKeydown(e: KeyboardEvent) {
  if (!open.value && e.key === 'ArrowDown' && hasResults.value) {
    open.value = true
    activeIndex.value = 0
    e.preventDefault()
    return
  }

  switch (e.key) {
    case 'ArrowDown':
      e.preventDefault()
      if (!open.value) { open.value = true; activeIndex.value = 0; return }
      activeIndex.value = Math.min(activeIndex.value + 1, results.value.length - 1)
      scrollIntoView()
      break
    case 'ArrowUp':
      e.preventDefault()
      if (activeIndex.value <= 0) {
        activeIndex.value = -1
        open.value = false
      } else {
        activeIndex.value = Math.max(activeIndex.value - 1, 0)
        scrollIntoView()
      }
      break
    case 'Enter':
      e.preventDefault()
      if (open.value && activeIndex.value >= 0 && results.value[activeIndex.value]) {
        select(results.value[activeIndex.value])
      } else if (hasResults.value && results.value.length === 1) {
        select(results.value[0])
      }
      break
    case 'Escape':
      e.preventDefault()
      open.value = false
      activeIndex.value = -1
      inputRef.value?.blur()
      break
  }
}

function scrollIntoView() {
  if (!listRef.value || activeIndex.value < 0) return
  const items = listRef.value.querySelectorAll('[data-index]')
  const el = items[activeIndex.value] as HTMLElement
  if (el) el.scrollIntoView({ block: 'nearest' })
}

// ── Click outside ──
function onDocumentClick(e: MouseEvent) {
  const target = e.target as HTMLElement
  if (!target.closest('[data-candidate-search]')) {
    open.value = false
  }
}

onMounted(() => document.addEventListener('click', onDocumentClick))
onUnmounted(() => document.removeEventListener('click', onDocumentClick))

// ── Sync external modelValue changes ──
watch(() => props.modelValue, (val) => {
  if (val !== selected.value) {
    selected.value = val
    if (val) query.value = val.candidateCode
  }
})

// ── Watch input to trigger search ──
watch(query, () => {
  if (!selected.value) triggerSearch()
  else if (!isExactMatch.value) {
    selected.value = null
    emit('update:modelValue', null)
    triggerSearch()
  }
})

// ── Status badge color ──
function statusColor(status?: string): string {
  switch (status?.toLowerCase()) {
    case 'active': return 'bg-blue-100 text-blue-700'
    case 'pending': return 'bg-amber-100 text-amber-700'
    case 'registered': return 'bg-blue-100 text-blue-700'
    case 'exam done': return 'bg-amber-100 text-amber-700'
    case 'investigating': return 'bg-violet-100 text-violet-700'
    case 'assessed': return 'bg-teal-100 text-teal-700'
    case 'approved': return 'bg-green-100 text-green-700'
    case 'rejected': return 'bg-red-100 text-red-700'
    case 'on hold': return 'bg-slate-100 text-slate-600'
    case 'passed': return 'bg-emerald-100 text-emerald-700'
    case 'pass interest': return 'bg-emerald-100 text-emerald-700'
    case 'fail interest': return 'bg-rose-100 text-rose-700'
    default: return 'bg-slate-100 text-slate-600'
  }
}
</script>

<template>
  <div data-candidate-search class="relative">
    <!-- Label -->
    <label class="mb-1.5 block font-mono text-[11px] font-medium uppercase tracking-wider text-slate-400">
      Search Candidate
    </label>

    <!-- Input -->
    <div class="relative">
      <!-- Search icon -->
      <span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2">
        <svg
          class="h-4 w-4 transition-colors"
          :class="loading ? 'text-blue-400' : query ? 'text-slate-500' : 'text-slate-300'"
          viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
          stroke-linecap="round" stroke-linejoin="round"
        >
          <circle cx="11" cy="11" r="8" />
          <path d="M21 21l-4.35-4.35" />
        </svg>
      </span>

      <input
        ref="inputRef"
        v-model="query"
        type="text"
        placeholder="Search by ID, name or phone..."
        class="w-full rounded-lg border py-2.5 pl-9 pr-9 text-sm text-slate-700 placeholder-slate-400 outline-none transition-all"
        :class="{
          'border-emerald-300 bg-emerald-50/50 ring-1 ring-emerald-200': isExactMatch && selected,
          'border-rose-300 bg-rose-50/50 ring-1 ring-rose-200': !loading && query.length >= 3 && !hasResults && !selected,
          'border-slate-300 hover:border-slate-400 focus:border-blue-400 focus:ring-2 focus:ring-blue-100': !isExactMatch && (query.length < 3 || hasResults || loading),
        }"
        @focus="query.length >= 3 && hasResults ? (open = true) : null"
        @keydown="onKeydown"
      />

      <!-- Right icons: loading / clear / check -->
      <span class="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1">
        <!-- Loading spinner -->
        <svg v-if="loading" class="h-4 w-4 animate-spin text-blue-400" viewBox="0 0 24 24" fill="none">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
        <!-- Clear button -->
        <button
          v-else-if="showClearBtn || selected"
          type="button"
          class="flex h-4 w-4 items-center justify-center rounded-full transition-colors"
          :class="isExactMatch ? 'text-emerald-500 hover:text-emerald-700' : 'text-slate-400 hover:text-slate-600'"
          @click="clearSelection"
        >
          <svg v-if="isExactMatch" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
            <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd" />
          </svg>
          <svg v-else class="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
            <path fill-rule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clip-rule="evenodd" />
          </svg>
        </button>
        <!-- Default search icon when empty -->
      </span>
    </div>

    <!-- Helper text -->
    <p v-if="!query.trim() && !selected" class="mt-1.5 text-xs text-slate-400">
      Type at least 3 characters to search
    </p>
    <p v-else-if="query.trim().length > 0 && query.trim().length < 3" class="mt-1.5 text-xs text-amber-500">
      Continue typing... (minimum 3 characters)
    </p>

    <!-- Results dropdown -->
    <transition
      enter-active-class="transition-all duration-150 ease-out"
      enter-from-class="scale-95 opacity-0 -translate-y-1"
      enter-to-class="scale-100 opacity-100 translate-y-0"
      leave-active-class="transition-all duration-100 ease-in"
      leave-from-class="scale-100 opacity-100"
      leave-to-class="scale-95 opacity-0 -translate-y-1"
    >
      <div
        v-if="open && hasResults"
        ref="listRef"
        class="absolute left-0 right-0 top-full z-50 mt-1.5 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg"
      >
        <!-- Results count -->
        <div class="border-b border-slate-100 bg-slate-50 px-4 py-2">
          <p class="text-xs font-medium text-slate-500">
            {{ resultCount }} candidate{{ resultCount !== 1 ? 's' : '' }} found
          </p>
        </div>

        <!-- Results list -->
        <div class="max-h-64 overflow-y-auto">
          <button
            v-for="(candidate, i) in results"
            :key="candidate.id"
            :data-index="i"
            type="button"
            class="flex w-full items-center gap-3 px-4 py-3 text-left transition-all"
            :class="{
              'bg-blue-50': activeIndex === i,
              'hover:bg-slate-50': activeIndex !== i,
              'border-b border-slate-50': i < results.length - 1,
            }"
            @mouseenter="activeIndex = i"
            @mousedown.prevent="select(candidate)"
          >
            <!-- Avatar -->
            <div
              class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold"
              :class="activeIndex === i ? 'bg-blue-200 text-blue-800' : 'bg-slate-100 text-slate-600'"
            >
              {{ candidate.name.charAt(0) }}
            </div>

            <!-- Info -->
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-2">
                <span class="font-mono text-xs font-semibold text-blue-600">
                  {{ candidate.candidateCode }}
                </span>
                <span class="truncate text-sm font-medium text-slate-800" v-html="highlightText(candidate.name, query)"></span>
              </div>
              <div class="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-slate-400">
                <span v-if="candidate.province" class="inline-flex items-center gap-1">
                  <svg class="h-3 w-3" viewBox="0 0 20 20" fill="currentColor">
                    <path fill-rule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clip-rule="evenodd" />
                  </svg>
                  {{ candidate.province }}
                </span>
                <span v-if="candidate.organization" class="inline-flex items-center gap-1">
                  <svg class="h-3 w-3" viewBox="0 0 20 20" fill="currentColor">
                    <path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z" />
                  </svg>
                  {{ candidate.organization }}
                </span>
                <span v-if="candidate.status" class="inline-flex items-center gap-1">
                  <span class="rounded-full px-1.5 py-0.5 text-[10px] font-medium" :class="statusColor(candidate.status)">
                    {{ candidate.status }}
                  </span>
                </span>
              </div>
            </div>

            <!-- Arrow -->
            <svg class="h-4 w-4 shrink-0 text-slate-300" viewBox="0 0 20 20" fill="currentColor">
              <path fill-rule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clip-rule="evenodd" />
            </svg>
          </button>
        </div>

        <!-- Keyboard hint -->
        <div class="border-t border-slate-100 bg-slate-50 px-4 py-2">
          <div class="flex items-center gap-3 text-[10px] text-slate-400">
            <span class="inline-flex items-center gap-1">
              <kbd class="rounded border border-slate-200 bg-white px-1 py-0.5 font-mono text-[9px] text-slate-500">↑</kbd>
              <kbd class="rounded border border-slate-200 bg-white px-1 py-0.5 font-mono text-[9px] text-slate-500">↓</kbd>
              Navigate
            </span>
            <span class="inline-flex items-center gap-1">
              <kbd class="rounded border border-slate-200 bg-white px-1 py-0.5 font-mono text-[9px] text-slate-500">Enter</kbd>
              Select
            </span>
            <span class="inline-flex items-center gap-1">
              <kbd class="rounded border border-slate-200 bg-white px-1 py-0.5 font-mono text-[9px] text-slate-500">Esc</kbd>
              Close
            </span>
          </div>
        </div>
      </div>
    </transition>

    <!-- Empty state -->
    <transition name="fade">
      <div
        v-if="!loading && query.trim().length >= 3 && !hasResults && !open"
        class="mt-2 rounded-lg border border-rose-200 bg-rose-50/50 px-4 py-3"
      >
        <div class="flex items-center gap-2">
          <svg class="h-4 w-4 shrink-0 text-rose-400" viewBox="0 0 20 20" fill="currentColor">
            <path fill-rule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clip-rule="evenodd" />
          </svg>
          <div>
            <p class="text-xs font-medium text-rose-700">No candidates found</p>
            <p class="mt-0.5 text-[11px] text-rose-500">Try a different name, ID or phone number</p>
          </div>
        </div>
      </div>
    </transition>

    <!-- Selected candidate card -->
    <transition
      enter-active-class="transition-all duration-200 ease-out"
      enter-from-class="scale-95 opacity-0 -translate-y-2"
      enter-to-class="scale-100 opacity-100 translate-y-0"
    >
      <div
        v-if="selected && isExactMatch"
        class="mt-3 overflow-hidden rounded-xl border border-emerald-200 bg-gradient-to-r from-emerald-50 to-emerald-50/30"
      >
        <div class="flex items-start gap-4 p-4">
          <!-- Avatar -->
          <div class="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-lg font-bold text-emerald-700 shadow-sm">
            {{ selected.name.charAt(0) }}
          </div>

          <!-- Details -->
          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-2">
              <h4 class="text-sm font-bold text-slate-800">{{ selected.name }}</h4>
              <span class="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                {{ selected.candidateCode }}
              </span>
            </div>
            <div class="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
              <span v-if="selected.province" class="inline-flex items-center gap-1.5">
                <svg class="h-3.5 w-3.5 text-slate-400" viewBox="0 0 20 20" fill="currentColor">
                  <path fill-rule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clip-rule="evenodd" />
                </svg>
                {{ selected.province }}
              </span>
              <span v-if="selected.organization" class="inline-flex items-center gap-1.5">
                <svg class="h-3.5 w-3.5 text-slate-400" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z" />
                </svg>
                {{ selected.organization }}
              </span>
              <span v-if="selected.status" class="inline-flex items-center gap-1.5">
                <span class="rounded-full px-2 py-0.5 text-[10px] font-semibold" :class="statusColor(selected.status)">
                  {{ selected.status }}
                </span>
              </span>
            </div>
          </div>

          <!-- Change button -->
          <button
            type="button"
            class="shrink-0 rounded-lg border border-emerald-200 bg-white px-3 py-1.5 text-xs font-medium text-emerald-700 transition-all hover:border-emerald-300 hover:bg-emerald-50"
            @click="clearSelection"
          >
            Change
          </button>
        </div>
      </div>
    </transition>
  </div>
</template>

<style scoped>
.fade-enter-active, .fade-leave-active { transition: opacity 0.15s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
</style>
