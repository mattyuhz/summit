<script setup lang="ts">
import { settingsStore } from '~/utils/db'
import { fmtMiles, fmtPlannedRange, tripTotals } from '~/utils/tripmath'
import { PRIORITY_LABELS } from '~/utils/types'

const { trails, loaded } = useTrails()
const { trips } = useTrips()
const upcoming = computed(() =>
  trips.value
    .filter((t) => t.status === 'planned')
    .sort((a, b) => (a.plannedStart || '9999') < (b.plannedStart || '9999') ? -1 : 1)
    .slice(0, 4),
)
const recentTrips = computed(() =>
  trips.value
    .filter((t) => t.status === 'completed')
    .sort((a, b) => (b.actualStart || b.updatedAt) < (a.actualStart || a.updatedAt) ? -1 : 1)
    .slice(0, 4),
)
const lastBackup = ref('')

onMounted(async () => {
  lastBackup.value = await settingsStore.get('lastBackupAt')
})

const ideas = computed(() =>
  trails.value
    .filter((t) => t.status !== 'completed' && t.priority)
    .sort((a, b) => ['now', 'soon', 'someday'].indexOf(a.priority) - ['now', 'soon', 'someday'].indexOf(b.priority))
    .slice(0, 6),
)
const completed = computed(() => trails.value.filter((t) => t.status === 'completed').slice(0, 6))
const needsLook = computed(() => trails.value.filter((t) => t.flags.length > 0).slice(0, 6))

const backupNote = computed(() => {
  if (!trails.value.length) return ''
  if (!lastBackup.value) return 'You haven\'t downloaded a backup yet.'
  const days = Math.floor((Date.now() - new Date(lastBackup.value).getTime()) / 86400000)
  if (days === 0) return ''
  if (days < 14) return ''
  return `Your last backup was ${days} days ago.`
})
</script>

<template>
  <div>
    <h1>Welcome back</h1>
    <p class="muted">
      Everything here is saved on this device only.
      <NuxtLink to="/data">Backups</NuxtLink> keep it safe.
    </p>

    <div v-if="backupNote" class="notice">
      {{ backupNote }} <NuxtLink to="/data">Download one now</NuxtLink> — it only takes a moment.
    </div>

    <div v-if="loaded && trails.length === 0" class="card">
      <h2>Let's get your trails in</h2>
      <p>Start by bringing in your spreadsheet, or add your first trail by hand.</p>
      <p>
        <NuxtLink to="/data" class="btn">Bring in the spreadsheet</NuxtLink>
        &nbsp;
        <NuxtLink to="/trails/new" class="btn secondary">Add a trail</NuxtLink>
      </p>
    </div>

    <template v-else-if="loaded">
      <div class="card">
        <h2>Trips up next</h2>
        <p v-if="!upcoming.length" class="muted">
          Nothing planned yet. <NuxtLink to="/plan">Plan a trip</NuxtLink> — pick trails, lay out the days, watch the miles add up.
        </p>
        <NuxtLink v-for="t in upcoming" :key="t.id" :to="`/trips/${t.id}`" class="trail-item">
          <span class="name">{{ t.name }}</span>
          <div class="facts">{{ [fmtPlannedRange(t.plannedStart, t.days.length) || 'no date yet', tripTotals(t).hasMiles ? fmtMiles(tripTotals(t).miles) + ' mi' : '', `${t.days.length} day${t.days.length === 1 ? '' : 's'}`].filter(Boolean).join(' · ') }}</div>
        </NuxtLink>
      </div>

      <div v-if="recentTrips.length" class="card">
        <h2>Recent trips</h2>
        <NuxtLink v-for="t in recentTrips" :key="t.id" :to="`/trips/${t.id}`" class="trail-item">
          <span class="name">{{ t.name }}</span>
          <span v-if="t.favorite" style="margin-left:6px">★</span>
          <div class="facts">{{ [t.actualStart, t.rating ? '★'.repeat(t.rating) : ''].filter(Boolean).join(' · ') }}</div>
        </NuxtLink>
      </div>

      <div class="card">
        <h2>Trail ideas up next</h2>
        <p v-if="!ideas.length" class="muted">No trails have a priority yet. Open a trail and set it to Now, Soon, or Someday.</p>
        <NuxtLink v-for="t in ideas" :key="t.id" :to="`/trails/${t.id}`" class="trail-item">
          <span class="name">{{ t.name }}</span>
          <span class="badge priority" style="margin-left:8px">{{ PRIORITY_LABELS[t.priority as 'now'|'soon'|'someday'] }}</span>
          <div class="facts">{{ [t.location || t.stateRegion, t.estMiles ? t.estMiles + ' miles' : ''].filter(Boolean).join(' · ') }}</div>
        </NuxtLink>
      </div>

      <div class="card">
        <h2>Completed trails</h2>
        <p v-if="!completed.length" class="muted">Nothing marked completed yet.</p>
        <NuxtLink v-for="t in completed" :key="t.id" :to="`/trails/${t.id}`" class="trail-item">
          <span class="name">{{ t.name }}</span>
          <div class="facts">{{ [t.location || t.stateRegion, t.importedStatus.replace(/\s+/g, ' ')].filter(Boolean).join(' · ') }}</div>
        </NuxtLink>
      </div>

      <div v-if="needsLook.length" class="card">
        <h2>Worth a second look</h2>
        <p class="muted small">These trails came in from the spreadsheet with a value that wasn't fully clear.</p>
        <NuxtLink v-for="t in needsLook" :key="t.id" :to="`/trails/${t.id}`" class="trail-item">
          <span class="name">{{ t.name }}</span>
          <div class="flag-note">{{ t.flags[0] }}</div>
        </NuxtLink>
      </div>
    </template>
  </div>
</template>
