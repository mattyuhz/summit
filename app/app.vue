<script setup lang="ts">
import { askToKeepData } from '~/utils/db'

onMounted(() => { askToKeepData() })
</script>

<template>
  <div>
    <header class="topbar">
      <NuxtLink to="/" class="brand" aria-label="Summit home">
        <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 20 L9 6 L13 13 L16 9 L22 20 Z" fill="#fff"/></svg>
        Summit
      </NuxtLink>
      <nav aria-label="Main">
        <NuxtLink to="/">Home</NuxtLink>
        <NuxtLink to="/trails">Trails</NuxtLink>
        <NuxtLink to="/plan">Plan</NuxtLink>
        <NuxtLink to="/trips">Trips</NuxtLink>
        <NuxtLink to="/data">Backup</NuxtLink>
      </nav>
    </header>
    <main class="container">
      <NuxtPage />
    </main>
  </div>
</template>
