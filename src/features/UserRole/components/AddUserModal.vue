<script setup lang="ts">
import { reactive, ref } from 'vue'
import type { NewUserInput } from '../types/user'
import BaseButton from '@/components/base/BaseButton.vue'

const props = defineProps<{
  open: boolean
  submitting: boolean
  roleOptions: string[]
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'submit', payload: NewUserInput): void
}>()

const form = reactive<NewUserInput>({ name: '', email: '', role: props.roleOptions[0] ?? '', password: '' })
const touched = ref(false)
const showPassword = ref(false)

const isValid = () => form.name.trim().length > 1 && /\S+@\S+\.\S+/.test(form.email) && form.role && form.password && form.password.length >= 6

function reset() {
  form.name = ''
  form.email = ''
  form.role = props.roleOptions[0] ?? ''
  form.password = ''
  touched.value = false
  showPassword.value = false
}

function onClose() {
  reset()
  emit('close')
}

function onSubmit() {
  touched.value = true
  if (!isValid()) return
  emit('submit', { ...form })
  reset()
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/30"
      @keydown.esc="onClose"
    >
      <div
        class="mx-4 w-full max-w-sm overflow-hidden rounded-lg bg-white shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-user-title"
      >
        <div class="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 id="add-user-title" class="m-0 text-base font-semibold text-slate-900">
            Add user
          </h2>
          <button
            type="button"
            class="cursor-pointer border-none bg-transparent p-1 text-xl leading-none text-slate-400 hover:text-slate-600"
            aria-label="Close"
            @click="onClose"
          >
            ×
          </button>
        </div>

        <form class="flex flex-col gap-3.5 p-5" @submit.prevent="onSubmit">
          <label class="flex flex-col gap-1.5 text-[13px] text-slate-600">
            <span>Name</span>
            <input
              v-model.trim="form.name"
              type="text"
              placeholder="A. Person"
              autocomplete="off"
              class="rounded-md border border-slate-200 bg-[#eef1f4] px-2.5 py-2 text-sm text-slate-900 outline-none transition focus:border-blue-700 focus:ring-2 focus:ring-blue-200"
            />
            <small v-if="touched && form.name.trim().length <= 1" class="text-xs text-red-600">
              Enter a full name.
            </small>
          </label>

          <label class="flex flex-col gap-1.5 text-[13px] text-slate-600">
            <span>Email</span>
            <input
              v-model.trim="form.email"
              type="email"
              placeholder="person@pnc.org"
              autocomplete="off"
              class="rounded-md border border-slate-200 bg-[#eef1f4] px-2.5 py-2 text-sm text-slate-900 outline-none transition focus:border-blue-700 focus:ring-2 focus:ring-blue-200"
            />
            <small v-if="touched && !/\S+@\S+\.\S+/.test(form.email)" class="text-xs text-red-600">
              Enter a valid email address.
            </small>
          </label>

          <label class="flex flex-col gap-1.5 text-[13px] text-slate-600">
            <span>Role</span>
            <select
              v-model="form.role"
              class="rounded-md border border-slate-200 bg-[#eef1f4] px-2.5 py-2 text-sm text-slate-900 outline-none transition focus:border-blue-700 focus:ring-2 focus:ring-blue-200"
            >
              <option v-for="role in roleOptions" :key="role" :value="role">{{ role }}</option>
            </select>
          </label>

          <label class="flex flex-col gap-1.5 text-[13px] text-slate-600">
            <span>Password</span>
            <div class="relative">
              <input
                v-model="form.password"
                :type="showPassword ? 'text' : 'password'"
                placeholder="Enter password"
                autocomplete="new-password"
                class="rounded-md border border-slate-200 bg-[#eef1f4] px-2.5 py-2 pr-10 text-sm text-slate-900 outline-none transition focus:border-blue-700 focus:ring-2 focus:ring-blue-200"
              />
              <button
                type="button"
                class="absolute inset-y-0 right-0 flex cursor-pointer items-center px-3 text-slate-400 hover:text-slate-600"
                @click="showPassword = !showPassword"
                :aria-label="showPassword ? 'Hide password' : 'Show password'"
              >
                <svg v-if="showPassword" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243l4.243 4.243z" />
                </svg>
                <svg v-else class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                  <path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </button>
            </div>
            <small v-if="touched && (!form.password || form.password.length < 6)" class="text-xs text-red-600">
              Password must be at least 6 characters.
            </small>
          </label>

          <p class="m-0 text-xs text-slate-400">
            New users are invited by email and start in <strong class="font-semibold">Invited</strong> status.
          </p>

          <div class="mt-1 flex justify-end gap-2">
            <BaseButton variant="secondary" size="small" @click="onClose">
              Cancel
            </BaseButton>
            <BaseButton
              variant="primary"
              size="small"
              :loading="submitting"
              :disabled="submitting"
              type="submit"
            >
              {{ submitting ? 'Inviting…' : 'Invite user' }}
            </BaseButton>
          </div>
        </form>
      </div>
    </div>
  </Teleport>
</template>
