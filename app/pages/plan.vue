<script setup lang="ts">
import { settingsStore, trailStore, tripStore } from '~/utils/db'
import { dayTotals, fmtDuration, fmtGain, fmtMiles, segmentMinutes, tripTotals } from '~/utils/tripmath'
import { newDay, newSegment, newTrip, type Trail, type Trip, type TripDay } from '~/utils/types'

const route = useRoute()
const router = useRouter()
const { trails } = useTrails()
const { refresh: refreshTrips } = useTrips()

const trip = ref<Trip>(newTrip())
const editingExisting = ref(false)
const loadedDraft = ref(false)
const saving = ref(false)

const DRAFT_KEY = 'planDraft'

onMounted(async () => {
  const tripId = route.query.trip as string | undefined
  const trailId = route.query.trail as string | undefined
  if (tripId) {
    const existing = await tripStore.get(tripId)
    if (existing) {
      trip.value = existing
      editingExisting.value = true
      return
    }
  }
  if (trailId) {
    const t = await trailStore.get(trailId)
    trip.value = newTrip()
    if (t) addTrailToDay(trip.value.days[0]!, t)
    return
  }
  const draft = await settingsStore.get(DRAFT_KEY)
  if (draft) {
    try {
      trip.value = JSON.parse(draft)
      loadedDraft.value = true
    } catch { /* stale draft — start fresh */ }
  }
})

// Keep an unsaved plan through a refresh (not when editing a saved trip).
let draftTimer: ReturnType<typeof setTimeout> | null = null
watch(trip, () => {
  if (editingExisting.value) return
  if (draftTimer) clearTimeout(draftTimer)
  draftTimer = setTimeout(() => {
    settingsStore.set(DRAFT_KEY, JSON.stringify(trip.value))
  }, 400)
}, { deep: true })

const totals = computed(() => tripTotals(trip.value))

// ---------- adding segments ----------
const search = ref<Record<string, string>>({})
const openDay = ref('')

function suggestions(dayId: string): Trail[] {
  const q = (search.value[dayId] || '').trim().toLowerCase()
  if (!q) return []
  return trails.value
    .filter((t) => t.name.toLowerCase().includes(q) || t.location.toLowerCase().includes(q))
    .slice(0, 6)
}

function addTrailToDay(day: TripDay, t: Trail) {
  day.segments.push(newSegment({
    trailId: t.id,
    name: t.name,
    miles: t.estMiles,
    gainFt: t.elevationGainFt,
    minutes: t.estMinutes,
  }))
  if (!trip.value.name) trip.value.name = t.name
}

function pickSuggestion(day: TripDay, t: Trail) {
  addTrailToDay(day, t)
  search.value[day.id] = ''
  openDay.value = ''
}

function addCustom(day: TripDay) {
  const name = (search.value[day.id] || '').trim() || 'Custom leg'
  day.segments.push(newSegment({ name }))
  search.value[day.id] = ''
  openDay.value = ''
}

// ---------- days & segments ----------
function addDay() {
  trip.value.days.push(newDay())
}
function removeDay(i: number) {
  const day = trip.value.days[i]!
  if (day.segments.length && !confirm(`Remove Day ${i + 1} and everything on it?`)) return
  trip.value.days.splice(i, 1)
  if (!trip.value.days.length) trip.value.days.push(newDay())
}
function removeSegment(day: TripDay, i: number) {
  day.segments.splice(i, 1)
}
function moveSegment(day: TripDay, i: number, dir: -1 | 1) {
  const j = i + dir
  if (j < 0 || j >= day.segments.length) return
  const s = day.segments[i]!
  day.segments.splice(i, 1)
  day.segments.splice(j, 0, s)
}
function moveToDay(fromDay: TripDay, i: number, toIndex: number) {
  const target = trip.value.days[toIndex]
  if (!target || target === fromDay) return
  const s = fromDay.segments[i]!
  fromDay.segments.splice(i, 1)
  target.segments.push(s)
}

function numInput(e: Event): number | null {
  const v = (e.target as HTMLInputElement).value
  const n = Number(v)
  return v.trim() === '' || !Number.isFinite(n) ? null : n
}

function autoTime(s: { miles: number | null; gainFt: number | null; minutes: number | null }): string {
  const m = segmentMinutes(s as any)
  return m == null ? '—' : fmtDuration(m)
}

// ---------- saving ----------
const canSave = computed(() => trip.value.days.some((d) => d.segments.length > 0))

async function savePlan() {
  if (!canSave.value || saving.value) return
  saving.value = true
  if (!trip.value.name.trim()) {
    trip.value.name = trip.value.days.flatMap((d) => d.segments)[0]?.name || 'Trip'
  }
  await tripStore.put(trip.value)
  await refreshTrips()
  if (!editingExisting.value) await settingsStore.set(DRAFT_KEY, '')
  router.push(`/trips/${trip.value.id}`)
}

async function discard() {
  if (!confirm('Clear this plan and start over?')) return
  trip.value = newTrip()
  await settingsStore.set(DRAFT_KEY, '')
  loadedDraft.value = false
}
</script>

<template>
  <div>
    <h1>{{ editingExisting ? 'Edit the plan' : 'Plan a trip' }}</h1>

    <div class="plan-stats" aria-live="polite">
      <div class="stat">
        <div class="num">{{ totals.hasMiles ? fmtMiles(totals.miles) : '0' }}</div>
        <div class="label">miles</div>
      </div>
      <div class="stat">
        <div class="num">{{ totals.hasGain ? fmtGain(totals.gainFt) : '—' }}</div>
        <div class="label">ft of climbing</div>
      </div>
      <div class="stat">
        <div class="num">{{ totals.hasTime ? fmtDuration(totals.minutes) : '—' }}</div>
        <div class="label">est. time</div>
      </div>
      <div class="stat">
        <div class="num">{{ trip.days.length }}</div>
        <div class="label">{{ trip.days.length === 1 ? 'day' : 'days' }}</div>
      </div>
    </div>

    <p v-if="loadedDraft" class="muted small">
      Picked up where you left off. <a href="#" @click.prevent="discard">Start over instead</a>
    </p>

    <div class="form-grid">
      <label class="field">
        <span>Trip name</span>
        <input v-model="trip.name" type="text" placeholder="Named after the first trail unless you say otherwise">
      </label>
      <label class="field">
        <span>Planned start date <span class="muted">(optional)</span></span>
        <input v-model="trip.plannedStart" type="date">
      </label>
    </div>

    <div v-for="(day, di) in trip.days" :key="day.id" class="day-card">
      <div class="day-head">
        <h2 style="border: none; margin: 0; padding: 0">Day {{ di + 1 }}</h2>
        <span class="muted small">
          <template v-if="day.segments.length">
            {{ fmtMiles(dayTotals(day).miles) }} mi · {{ dayTotals(day).hasGain ? fmtGain(dayTotals(day).gainFt) + ' ft' : '—' }} · {{ dayTotals(day).hasTime ? fmtDuration(dayTotals(day).minutes) : '—' }}
          </template>
          <template v-else>nothing yet</template>
        </span>
        <button v-if="trip.days.length > 1" class="btn small danger" style="margin-left:auto" @click="removeDay(di)">Remove day</button>
      </div>

      <div v-for="(s, si) in day.segments" :key="s.id" class="seg-row">
        <div class="seg-name">
          <NuxtLink v-if="s.trailId" :to="`/trails/${s.trailId}`">{{ s.name }}</NuxtLink>
          <input v-else v-model="s.name" type="text" :aria-label="`Name for this leg`">
        </div>
        <div class="seg-controls">
          <label>
            <span class="small muted">miles</span>
            <input type="number" step="0.1" min="0" :value="s.miles ?? ''" :aria-label="`Miles for ${s.name}`" @input="s.miles = numInput($event)">
          </label>
          <label>
            <span class="small muted">ft gain</span>
            <input type="number" step="50" min="0" :value="s.gainFt ?? ''" :aria-label="`Elevation gain for ${s.name}`" @input="s.gainFt = numInput($event)">
          </label>
          <label>
            <span class="small muted">time</span>
            <input type="text" readonly :value="autoTime(s)" tabindex="-1" :aria-label="`Estimated time for ${s.name}`">
          </label>
          <div class="seg-actions">
            <button class="btn small secondary" :disabled="si === 0" aria-label="Move up" @click="moveSegment(day, si, -1)">↑</button>
            <button class="btn small secondary" :disabled="si === day.segments.length - 1" aria-label="Move down" @click="moveSegment(day, si, 1)">↓</button>
            <select v-if="trip.days.length > 1" :value="di" :aria-label="`Move ${s.name} to another day`" @change="moveToDay(day, si, Number(($event.target as HTMLSelectElement).value))">
              <option v-for="(d2, i2) in trip.days" :key="d2.id" :value="i2">Day {{ i2 + 1 }}</option>
            </select>
            <button class="btn small danger" :aria-label="`Remove ${s.name}`" @click="removeSegment(day, si)">✕</button>
          </div>
        </div>
      </div>

      <div class="add-seg">
        <input
          v-model="search[day.id]"
          type="search"
          :placeholder="trails.length ? 'Add a trail — start typing a name' : 'No trails yet — import your spreadsheet first'"
          :aria-label="`Add a trail to Day ${di + 1}`"
          @focus="openDay = day.id"
          @keydown.enter.prevent="suggestions(day.id).length ? pickSuggestion(day, suggestions(day.id)[0]!) : addCustom(day)"
        >
        <div v-if="openDay === day.id && (search[day.id] || '').trim()" class="suggest">
          <button v-for="t in suggestions(day.id)" :key="t.id" class="suggest-item" @mousedown.prevent="pickSuggestion(day, t)">
            {{ t.name }}
            <span class="muted small">{{ [t.location || t.stateRegion, t.estMiles != null ? t.estMiles + ' mi' : ''].filter(Boolean).join(' · ') }}</span>
          </button>
          <button class="suggest-item muted" @mousedown.prevent="addCustom(day)">
            Add "{{ (search[day.id] || '').trim() }}" as a custom leg
          </button>
        </div>
      </div>
    </div>

    <p>
      <button class="btn secondary" @click="addDay">+ Add a day</button>
    </p>

    <p style="display:flex; gap:8px">
      <button class="btn" :disabled="!canSave" @click="savePlan">{{ editingExisting ? 'Save changes' : 'Save this plan' }}</button>
      <NuxtLink v-if="editingExisting" class="btn secondary" :to="`/trips/${trip.id}`">Cancel</NuxtLink>
      <button v-else-if="canSave || trip.name" class="btn secondary" @click="discard">Start over</button>
    </p>
    <p v-if="!canSave" class="muted small">Add at least one trail to a day and this becomes a saved trip.</p>
  </div>
</template>
