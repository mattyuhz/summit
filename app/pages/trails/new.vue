<script setup lang="ts">
import { newTrail } from '~/utils/types'

const { save } = useTrails()
const router = useRouter()
const trail = ref(newTrail())

async function onSave() {
  if (!trail.value.name.trim()) return
  await save(trail.value)
  router.push(`/trails/${trail.value.id}`)
}
</script>

<template>
  <div>
    <h1>Add a trail</h1>
    <p class="muted">Only the name is required — everything else can wait.</p>
    <div class="card">
      <TrailForm v-model="trail" @save="onSave" />
    </div>
  </div>
</template>
