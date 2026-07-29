<script setup lang="ts">
import { computed } from 'vue'
import BaseButton from '../../../components/base/BaseButton.vue'
import type { VoteChoice } from '../types/vote'

const props = defineProps<{
  selected?: VoteChoice
  pendingChoice?: VoteChoice | null
  comment: string
  disabled?: boolean
  submitting?: boolean
}>()

const emit = defineEmits<{
  select: [choice: VoteChoice | null]
  submit: []
  'update:comment': [value: string]
}>()

const options: { choice: VoteChoice; icon: string; activeClasses: string }[] = [
  { choice: 'Approve', icon: '✓', activeClasses: '!border-green-400 !bg-green-50 !text-green-700' },
  { choice: 'Reject', icon: '✗', activeClasses: '!border-rose-400 !bg-rose-50 !text-rose-700' },
  { choice: 'Abstain', icon: '○', activeClasses: '!border-slate-400 !bg-slate-100 !text-slate-700' },
]

/**
 * Determine if a choice button should appear as highlighted.
 * A button is highlighted if:
 * - It's the already-submitted vote (selected), OR
 * - It's the pending selection waiting for submission
 */
function isActive(choice: VoteChoice): boolean {
  return props.selected === choice || props.pendingChoice === choice
}

/**
 * Get the active classes for a choice button.
 */
function activeClasses(choice: VoteChoice): string {
  const opt = options.find(o => o.choice === choice)
  if (isActive(choice) && opt) return opt.activeClasses
  return '!border-slate-200 !text-slate-600 hover:!bg-slate-50'
}

const canSubmit = computed(() => !!props.pendingChoice && !props.disabled)

function handleSelect(choice: VoteChoice) {
  if (props.disabled) return
  // If this choice is already selected or pending, deselect
  if (props.selected === choice || props.pendingChoice === choice) {
    emit('select', null)
  } else {
    emit('select', choice)
  }
}
</script>

<template>
  <div class="border-t border-slate-100 px-6 py-5">
    <!-- Vote selection buttons -->
    <div class="flex flex-wrap items-center justify-center gap-3">
      <BaseButton
        v-for="opt in options"
        :key="opt.choice"
        variant="outline"
        :disabled="disabled || (submitting && isActive(opt.choice))"
        :class="activeClasses(opt.choice)"
        @click="handleSelect(opt.choice)"
      >
        <span class="flex items-center gap-1.5">
          <span
            class="flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold"
            :class="isActive(opt.choice)
              ? 'text-inherit'
              : 'text-slate-400'
            "
          >
            {{ opt.icon }}
          </span>
          {{ opt.choice }}
        </span>
      </BaseButton>
    </div>

    <!-- Comment input -->
    <div class="mt-4">
      <input
        type="text"
        class="w-full rounded border border-slate-200 px-3 py-2 text-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50"
        placeholder="Optional rationale for your vote..."
        :value="comment"
        :disabled="disabled || submitting"
        @input="emit('update:comment', ($event.target as HTMLInputElement).value)"
      />
    </div>

    <!-- Submit Vote button at center bottom -->
    <div class="mt-4 flex justify-center">
      <button
        type="button"
        :disabled="!canSubmit || submitting"
        class="inline-flex items-center gap-2 rounded px-8 py-2.5 text-sm font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-40"
        :class="canSubmit && !submitting
          ? 'bg-blue-600 text-white shadow-sm hover:bg-blue-700 hover:shadow-md active:scale-[0.98]'
          : 'bg-slate-100 text-slate-400'"
        @click="emit('submit')"
      >
        <!-- Spinner when submitting -->
        <svg
          v-if="submitting"
          class="h-4 w-4 animate-spin"
          viewBox="0 0 24 24"
          fill="none"
        >
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
        <!-- Check icon -->
        <svg v-else class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
          <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd" />
        </svg>
        {{ submitting ? 'Submitting...' : 'Submit Vote' }}
      </button>
    </div>
  </div>
</template>