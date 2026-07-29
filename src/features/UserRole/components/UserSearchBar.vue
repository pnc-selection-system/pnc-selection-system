<script setup lang="ts">
import BaseButton from '@/components/base/BaseButton.vue'

defineProps<{
  modelValue: string
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
  (e: 'add-user'): void
}>()

function onInput(event: Event) {
  emit('update:modelValue', (event.target as HTMLInputElement).value)
}
</script>

<template>
  <div class="mb-4 flex items-center justify-end">
    <BaseButton variant="primary" class="!h-9 !px-4 !text-sm !font-medium" @click="emit('add-user')">
      <span aria-hidden="true" class="mr-1">+</span> Add user
    </BaseButton>
  </div>

  <label class="flex max-w-[420px] items-center gap-2 text-slate-400">
    <span class="text-sm" aria-hidden="true">⌕</span>
    <input
      type="text"
      placeholder="Search users..."
      :value="modelValue"
      class="flex-1 border-none bg-transparent text-sm text-slate-600 outline-none placeholder:text-slate-400"
      @input="onInput"
      aria-label="Search users"
    />
  </label>
</template>
