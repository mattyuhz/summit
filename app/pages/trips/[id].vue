<script setup lang="ts">
import { tripStore } from '~/utils/db'
import { dayTotals, fmtDuration, fmtGain, fmtMiles, fmtPlannedRange, segmentMinutes, tripTotals } from '~/utils/tripmath'
import { TRIP_STATUS_LABELS, type Trip } from '~/utils/types'

const route = useRoute()
const router = useRouter()
const { save, remove, refresh } = useTrips()

const trip = ref<Trip | null>(null)
const missing = ref(false)
const recording = ref(false)

onMounted(async () => {
  const t = await tripStore.get(String(route.params.id))
  if (t) trip.value = t
  else missing.value = true
})

const totals = computed(() => trip.value ? tripTotals(trip.value) : null)

function startRecording() {
  const t = trip.value!
  if (t.actualMiles == null && totals.value?.hasMiles) t.actualMiles = Math.round(totals.value.miles * 10) / 10
  if (t.actualDays == null) t.actualDays = t.days.length
  if (!t.actualStart && t.plannedStart) t.actualStart = t.plannedStart
  recording.value = true
}

async function saveRecord() {
  const t = trip.value!
  t.status = 'completed'
  await save(t)
  recording.value = false
}

async function setStatus(status: Trip['status']) {
  const t = trip.value!
  t.status = status
  await save(t)
}

async function saveQuiet() {
  await save(trip.value!)
}

async function onDelete() {
  const t = trip.value!
  if (!confirm(`Delete the trip "${t.name}"? This can't be undone (unless you restore a backup).`)) return
  await remove(t.id)
  await refresh()
  router.push('/trips')
}

function numInput(e: Event): number | null {
  const v = (e.target as HTMLInputElement).value
  const n = Number(v)
  return v.trim() === '' || !Number.isFinite(n) ? null : n
}
</script>

<template>
  <div>
    <div v-if="missing" class="empty">
      <p>This trip wasn't found.</p>
      <NuxtLink to="/trips" class="btn secondary">Back to trips</NuxtLink>
    </div>

    <template v-else-if="trip">
      <p class="small" style="margin-top:16px"><NuxtLink to="/trips">← All trips</NuxtLink></p>
      <h1 style="margin-top:4px">
        {{ trip.name }}
        <span v-if="trip.favorite" aria-label="Favorite">★</span>
      </h1>
      <p>
        <span :class="`badge ${trip.status === 'completed' ? 'completed' : trip.status === 'planned' ? 'planned' : 'idea'}`">
          {{ TRIP_STATUS_LABELS[trip.status] }}
        </span>
        <span v-if="trip.status === 'planned' && trip.plannedStart" class="muted" style="margin-left:8px">
          {{ fmtPlannedRange(trip.plannedStart, trip.days.length) }}
        </span>
      </p>

      <!-- Big numbers -->
      <div v-if="totals" class="plan-stats">
        <div class="stat">
          <div class="num">{{ trip.status === 'completed' && trip.actualMiles != null ? trip.actualMiles : (totals.hasMiles ? fmtMiles(totals.miles) : '—') }}</div>
          <div class="label">{{ trip.status === 'completed' ? 'miles hiked' : 'miles' }}</div>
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
          <div class="num">{{ trip.status === 'completed' && trip.actualDays != null ? trip.actualDays : trip.days.length }}</div>
          <div class="label">days</div>
        </div>
      </div>

      <!-- Completed summary -->
      <div v-if="trip.status === 'completed' && !recording" class="card">
        <h2>How it went</h2>
        <dl class="facts">
          <template v-if="trip.rating != null"><dt>Rating</dt><dd aria-label="`${trip.rating} of 5 stars`">{{ '★'.repeat(trip.rating) + '☆'.repeat(5 - trip.rating) }}</dd></template>
          <template v-if="trip.actualStart"><dt>Dates</dt><dd>{{ trip.actualStart }}<template v-if="trip.actualEnd"> → {{ trip.actualEnd }}</template></dd></template>
          <template v-if="trip.rank != null"><dt>Personal rank</dt><dd>#{{ trip.rank }}</dd></template>
          <template v-if="trip.packListUrl"><dt>Packing list</dt><dd><a :href="trip.packListUrl" target="_blank" rel="noopener">Open it</a></dd></template>
        </dl>
        <p v-if="trip.notes" style="white-space: pre-wrap"><strong>Notes:</strong> {{ trip.notes }}</p>
        <button class="btn secondary" @click="recording = true">Edit how it went</button>
      </div>

      <!-- Record form -->
      <div v-if="recording" class="card">
        <h2>{{ trip.status === 'completed' ? 'Edit how it went' : 'Record this trip' }}</h2>
        <div class="form-grid">
          <label class="field">
            <span>First day</span>
            <input v-model="trip.actualStart" type="date">
          </label>
          <label class="field">
            <span>Last day</span>
            <input v-model="trip.actualEnd" type="date">
          </label>
          <label class="field">
            <span>Miles actually hiked</span>
            <input type="number" step="0.1" min="0" :value="trip.actualMiles ?? ''" @input="trip.actualMiles = numInput($event)">
          </label>
          <label class="field">
            <span>Days out</span>
            <input type="number" min="1" :value="trip.actualDays ?? ''" @input="trip.actualDays = numInput($event)">
          </label>
          <label class="field">
            <span>Rating</span>
            <div class="stars" role="radiogroup" aria-label="Rating out of five">
              <button
                v-for="n in 5" :key="n" type="button" class="star"
                role="radio" :aria-checked="trip.rating === n" :aria-label="`${n} star${n === 1 ? '' : 's'}`"
                @click="trip.rating = trip.rating === n ? null : n"
              >{{ (trip.rating ?? 0) >= n ? '★' : '☆' }}</button>
            </div>
          </label>
          <label class="field">
            <span>Personal rank <span class="muted">(optional)</span></span>
            <input type="number" min="1" :value="trip.rank ?? ''" @input="trip.rank = numInput($event)">
          </label>
          <label class="field" style="grid-column: 1 / -1">
            <span><input v-model="trip.favorite" type="checkbox" style="width:auto; margin-right:8px">Mark as a favorite</span>
          </label>
          <label class="field" style="grid-column: 1 / -1">
            <span>Packing list link <span class="muted">(e.g. mahonia.app)</span></span>
            <input v-model="trip.packListUrl" type="url" placeholder="https://mahonia.app/…">
          </label>
          <label class="field" style="grid-column: 1 / -1">
            <span>Trip notes</span>
            <textarea v-model="trip.notes" placeholder="What you'd want to remember next time" />
          </label>
        </div>
        <div style="display:flex; gap:8px">
          <button class="btn" @click="saveRecord">Save</button>
          <button class="btn secondary" @click="recording = false">Cancel</button>
        </div>
      </div>

      <!-- Itinerary -->
      <div class="card">
        <h2>The plan, day by day</h2>
        <div v-for="(day, di) in trip.days" :key="day.id" style="margin-bottom: 14px">
          <p style="margin: 0 0 6px">
            <strong>Day {{ di + 1 }}</strong>
            <span class="muted small" style="margin-left:8px" v-if="day.segments.length">
              {{ fmtMiles(dayTotals(day).miles) }} mi · {{ dayTotals(day).hasGain ? fmtGain(dayTotals(day).gainFt) + ' ft' : '—' }} · {{ dayTotals(day).hasTime ? fmtDuration(dayTotals(day).minutes) : '—' }}
            </span>
          </p>
          <p v-for="s in day.segments" :key="s.id" class="small" style="margin: 2px 0 2px 16px">
            <NuxtLink v-if="s.trailId" :to="`/trails/${s.trailId}`">{{ s.name }}</NuxtLink>
            <span v-else>{{ s.name }}</span>
            <span class="muted"> — {{ [s.miles != null ? s.miles + ' mi' : '', s.gainFt != null ? fmtGain(s.gainFt) + ' ft' : '', segmentMinutes(s) != null ? fmtDuration(segmentMinutes(s)!) : ''].filter(Boolean).join(' · ') || 'no numbers yet' }}</span>
          </p>
          <p v-if="!day.segments.length" class="small muted" style="margin-left:16px">Rest day / nothing planned</p>
        </div>
        <NuxtLink v-if="trip.status === 'planned'" class="btn secondary" :to="`/plan?trip=${trip.id}`">Edit the plan</NuxtLink>
      </div>

      <!-- Planned-date + packing list quick edits while planned -->
      <div v-if="trip.status === 'planned'" class="card">
        <div class="form-grid">
          <label class="field">
            <span>Planned start date</span>
            <input v-model="trip.plannedStart" type="date" @change="saveQuiet">
          </label>
          <label class="field">
            <span>Packing list link <span class="muted">(e.g. mahonia.app)</span></span>
            <input v-model="trip.packListUrl" type="url" placeholder="https://mahonia.app/…" @change="saveQuiet">
          </label>
        </div>
      </div>

      <!-- Actions -->
      <div style="display:flex; gap:8px; flex-wrap:wrap">
        <button v-if="trip.status === 'planned'" class="btn" @click="startRecording">We did it — record this trip</button>
        <button v-if="trip.status === 'planned'" class="btn secondary" @click="setStatus('cancelled')">Cancelled</button>
        <button v-if="trip.status === 'planned'" class="btn secondary" @click="setStatus('skipped')">Skipped</button>
        <button v-if="trip.status === 'cancelled' || trip.status === 'skipped'" class="btn secondary" @click="setStatus('planned')">Back to planned</button>
        <button class="btn danger" @click="onDelete">Delete trip</button>
      </div>
    </template>
  </div>
</template>
