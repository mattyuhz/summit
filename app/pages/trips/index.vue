<script setup lang="ts">
import { fmtDuration, fmtGain, fmtMiles, fmtPlannedRange, tripTotals } from '~/utils/tripmath'
import { TRIP_STATUS_LABELS, type Trip } from '~/utils/types'

const { trips, loaded } = useTrips()

const planned = computed(() =>
  trips.value
    .filter((t) => t.status === 'planned')
    .sort((a, b) => (a.plannedStart || '9999') < (b.plannedStart || '9999') ? -1 : 1),
)
const completed = computed(() =>
  trips.value
    .filter((t) => t.status === 'completed')
    .sort((a, b) => (b.actualStart || b.updatedAt) < (a.actualStart || a.updatedAt) ? -1 : 1),
)
const other = computed(() => trips.value.filter((t) => t.status === 'cancelled' || t.status === 'skipped'))

function facts(t: Trip): string {
  const tot = tripTotals(t)
  const parts = [
    t.status === 'completed' && t.actualMiles != null ? `${t.actualMiles} mi hiked` : (tot.hasMiles ? `${fmtMiles(tot.miles)} mi` : ''),
    tot.hasGain ? `${fmtGain(tot.gainFt)} ft` : '',
    tot.hasTime ? fmtDuration(tot.minutes) : '',
    `${t.days.length} day${t.days.length === 1 ? '' : 's'}`,
    t.status === 'planned' ? fmtPlannedRange(t.plannedStart, t.days.length) : (t.actualStart || ''),
  ]
  return parts.filter(Boolean).join(' · ')
}

function stars(n: number | null): string {
  return n == null ? '' : '★'.repeat(n) + '☆'.repeat(5 - n)
}
</script>

<template>
  <div>
    <h1>Trips</h1>
    <div class="toolbar">
      <NuxtLink to="/plan" class="btn">Plan a trip</NuxtLink>
    </div>

    <div v-if="loaded && trips.length === 0" class="empty">
      <p>No trips yet. This is where plans and memories live.</p>
      <NuxtLink to="/plan" class="btn">Plan your first trip</NuxtLink>
    </div>

    <template v-if="planned.length">
      <h2 style="margin-top: 24px">Up next</h2>
      <NuxtLink v-for="t in planned" :key="t.id" :to="`/trips/${t.id}`" class="trail-item">
        <span class="name">{{ t.name }}</span>
        <span class="badge planned" style="margin-left:8px">{{ TRIP_STATUS_LABELS[t.status] }}</span>
        <div class="facts">{{ facts(t) }}</div>
      </NuxtLink>
    </template>

    <template v-if="completed.length">
      <h2 style="margin-top: 24px">Completed</h2>
      <NuxtLink v-for="t in completed" :key="t.id" :to="`/trips/${t.id}`" class="trail-item">
        <span class="name">{{ t.name }}</span>
        <span v-if="t.favorite" aria-label="Favorite" style="margin-left:6px">★</span>
        <div class="facts">{{ [facts(t), stars(t.rating)].filter(Boolean).join(' · ') }}</div>
      </NuxtLink>
    </template>

    <template v-if="other.length">
      <h2 style="margin-top: 24px">Didn't happen</h2>
      <NuxtLink v-for="t in other" :key="t.id" :to="`/trips/${t.id}`" class="trail-item" style="opacity:0.6">
        <span class="name">{{ t.name }}</span>
        <span class="badge idea" style="margin-left:8px">{{ TRIP_STATUS_LABELS[t.status] }}</span>
      </NuxtLink>
    </template>
  </div>
</template>
