<script setup lang="ts">
import { PRIORITY_LABELS, STATUS_LABELS, type Trail } from '~/utils/types'

const { trails, loaded } = useTrails()

const search = ref('')
const statusFilter = ref('')
const regionFilter = ref('')
const permitFilter = ref('')
const maxMiles = ref('')
const maxDays = ref('')
const sortBy = ref('priority')

const regions = computed(() => [...new Set(trails.value.map((t) => t.stateRegion).filter(Boolean))].sort())
const permits = computed(() => [...new Set(trails.value.map((t) => t.permitType).filter(Boolean))].sort())

const priorityOrder = { now: 0, soon: 1, someday: 2, '': 3 }

const filtered = computed(() => {
  const q = search.value.trim().toLowerCase()
  let list = trails.value.filter((t) => {
    if (q && !(t.name.toLowerCase().includes(q) || t.location.toLowerCase().includes(q) || t.stateRegion.toLowerCase().includes(q))) return false
    if (statusFilter.value && t.status !== statusFilter.value) return false
    if (regionFilter.value && t.stateRegion !== regionFilter.value) return false
    if (permitFilter.value && t.permitType !== permitFilter.value) return false
    if (maxMiles.value && !(t.estMiles != null && t.estMiles <= Number(maxMiles.value))) return false
    if (maxDays.value && !(t.estDaysMin != null && t.estDaysMin <= Number(maxDays.value))) return false
    return true
  })
  const s = sortBy.value
  list = [...list].sort((a, b) => {
    if (s === 'name') return a.name.localeCompare(b.name)
    if (s === 'miles') return (a.estMiles ?? Infinity) - (b.estMiles ?? Infinity)
    if (s === 'region') return (a.stateRegion || 'zz').localeCompare(b.stateRegion || 'zz') || a.name.localeCompare(b.name)
    return (priorityOrder[a.priority] - priorityOrder[b.priority]) || a.name.localeCompare(b.name)
  })
  return list
})

function facts(t: Trail): string {
  const parts = [
    t.stateRegion,
    t.location,
    t.estMiles != null ? `${t.estMiles} miles` : (t.estMilesText || ''),
    t.estDaysMin != null ? (t.estDaysMin === t.estDaysMax ? `${t.estDaysMin} day${t.estDaysMin === 1 ? '' : 's'}` : `${t.estDaysMin}–${t.estDaysMax} days`) : '',
    t.permitType,
  ]
  return parts.filter(Boolean).join(' · ')
}
</script>

<template>
  <div>
    <h1>Trails</h1>
    <div class="toolbar">
      <input
        v-model="search"
        type="search"
        class="grow"
        placeholder="Search by name or place"
        aria-label="Search trails by name or place"
      >
      <NuxtLink to="/trails/new" class="btn">Add a trail</NuxtLink>
    </div>
    <div class="toolbar">
      <select v-model="statusFilter" aria-label="Filter by status">
        <option value="">Any status</option>
        <option v-for="(label, val) in STATUS_LABELS" :key="val" :value="val">{{ label }}</option>
      </select>
      <select v-model="regionFilter" aria-label="Filter by state or region">
        <option value="">Any state</option>
        <option v-for="r in regions" :key="r" :value="r">{{ r }}</option>
      </select>
      <select v-model="permitFilter" aria-label="Filter by permit type">
        <option value="">Any permit</option>
        <option v-for="p in permits" :key="p" :value="p">{{ p }}</option>
      </select>
      <select v-model="maxMiles" aria-label="Filter by length">
        <option value="">Any length</option>
        <option value="10">Up to 10 miles</option>
        <option value="25">Up to 25 miles</option>
        <option value="50">Up to 50 miles</option>
        <option value="100">Up to 100 miles</option>
      </select>
      <select v-model="maxDays" aria-label="Filter by days">
        <option value="">Any days</option>
        <option value="1">Day trip</option>
        <option value="3">Up to 3 days</option>
        <option value="7">Up to a week</option>
      </select>
      <select v-model="sortBy" aria-label="Sort trails">
        <option value="priority">Sort: priority</option>
        <option value="name">Sort: name</option>
        <option value="miles">Sort: length</option>
        <option value="region">Sort: state</option>
      </select>
    </div>

    <p v-if="loaded" class="muted small">{{ filtered.length }} of {{ trails.length }} trails</p>

    <div v-if="loaded && trails.length === 0" class="empty">
      <p>No trails yet.</p>
      <NuxtLink to="/data" class="btn">Bring in the spreadsheet</NuxtLink>
    </div>

    <NuxtLink v-for="t in filtered" :key="t.id" :to="`/trails/${t.id}`" class="trail-item">
      <span class="name">{{ t.name }}</span>
      <span :class="`badge ${t.status}`" style="margin-left:8px">{{ STATUS_LABELS[t.status] }}</span>
      <span v-if="t.priority" class="badge priority" style="margin-left:4px">{{ PRIORITY_LABELS[t.priority as 'now'|'soon'|'someday'] }}</span>
      <span v-if="t.flags.length" class="badge flag" style="margin-left:4px">Needs a look</span>
      <div class="facts">{{ facts(t) }}</div>
    </NuxtLink>
  </div>
</template>
