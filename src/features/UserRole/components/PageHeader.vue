<script setup lang="ts">
defineProps<{
  crumb?: string
  title?: string
}>()
</script>

<template>
  <header class="mb-5 flex flex-col gap-1.5">
    <p class="m-0 font-mono text-[11px] tracking-wider text-slate-400">
      {{ crumb ?? 'SETUP / USERS & ROLES' }}
    </p>
    <h1 class="m-0 mb-1 text-[26px] font-bold text-slate-900">
      {{ title ?? 'Users & roles' }}
    </h1>
  </header>
</template>
