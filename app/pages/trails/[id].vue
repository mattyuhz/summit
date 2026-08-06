<script setup lang="ts">
import { trailStore } from '~/utils/db'
import { fmtPlannedRange } from '~/utils/tripmath'
import { newDay, newSegment, newTrip, PRIORITY_LABELS, STATUS_LABELS, TRIP_STATUS_LABELS, type Trail } from '~/utils/types'

const route = useRoute()
const router = useRouter()
const { save, remove, refresh } = useTrails()
const { trips, save: saveTrip } = useTrips()

const tripsHere = computed(() =>
  trips.value.filter((tr) => tr.days.some((d) => d.segments.some((s) => s.trailId === trail.value?.id))),
)

/** Turn a spreadsheet "Completed …" note into a real recorded trip. */
async function convertToTrip() {
  const t = trail.value!
  const trip = newTrip({
    name: t.name,
    status: 'completed',
    days: [{ ...newDay(), segments: [newSegment({ trailId: t.id, name: t.name, miles: t.estMiles, gainFt: t.elevationGainFt, minutes: t.estMinutes })] }],
    actualMiles: t.estMiles,
    notes: t.importedStatus ? `From the spreadsheet: "${t.importedStatus.replace(/\s+/g, ' ')}" — confirm the dates.` : '',
  })
  await saveTrip(trip)
  router.push(`/trips/${trip.id}`)
}

const trail = ref<Trail | null>(null)
const editing = ref(false)
const draft = ref<Trail | null>(null)
const missing = ref(false)

onMounted(async () => {
  const t = await trailStore.get(String(route.params.id))
  if (t) trail.value = t
  else missing.value = true
})

function startEdit() {
  draft.value = JSON.parse(JSON.stringify(trail.value))
  editing.value = true
}
async function onSave() {
  if (!draft.value || !draft.value.name.trim()) return
  await save(draft.value)
  trail.value = { ...draft.value }
  editing.value = false
}
async function clearFlags() {
  if (!trail.value) return
  const t = { ...trail.value, flags: [] }
  await save(t)
  trail.value = t
}
async function onDelete() {
  if (!trail.value) return
  if (!confirm(`Delete "${trail.value.name}"? This can't be undone (unless you restore a backup).`)) return
  await remove(trail.value.id)
  await refresh()
  router.push('/trails')
}

function daysLabel(t: Trail): string {
  if (t.estDaysMin == null) return t.estDaysText
  return t.estDaysMin === t.estDaysMax ? `${t.estDaysMin}` : `${t.estDaysMin}–${t.estDaysMax}`
}
</script>

<template>
  <div>
    <div v-if="missing" class="empty">
      <p>This trail wasn't found.</p>
      <NuxtLink to="/trails" class="btn secondary">Back to trails</NuxtLink>
    </div>

    <template v-else-if="trail">
      <p class="small" style="margin-top:16px"><NuxtLink to="/trails">← All trails</NuxtLink></p>
      <h1 style="margin-top:4px">{{ trail.name }}</h1>
      <p>
        <span :class="`badge ${trail.status}`">{{ STATUS_LABELS[trail.status] }}</span>
        <span v-if="trail.priority" class="badge priority" style="margin-left:6px">Priority: {{ PRIORITY_LABELS[trail.priority as 'now'|'soon'|'someday'] }}</span>
      </p>

      <div v-if="trail.flags.length" class="notice">
        <strong>Worth a second look</strong>
        <ul style="margin:6px 0 8px; padding-left: 20px">
          <li v-for="f in trail.flags" :key="f">{{ f }}</li>
        </ul>
        <button class="btn small secondary" @click="clearFlags">Looks right — clear these notes</button>
      </div>

      <div v-if="!editing" class="card">
        <dl class="facts">
          <template v-if="trail.stateRegion"><dt>State/region</dt><dd>{{ trail.stateRegion }}</dd></template>
          <template v-if="trail.location"><dt>Location</dt><dd>{{ trail.location }}</dd></template>
          <template v-if="trail.estMiles != null || trail.estMilesText"><dt>Miles (est)</dt><dd>{{ trail.estMiles ?? trail.estMilesText }}</dd></template>
          <template v-if="trail.estDaysMin != null || trail.estDaysText"><dt>Days (est)</dt><dd>{{ daysLabel(trail) }}</dd></template>
          <template v-if="trail.elevationGainFt != null"><dt>Elevation gain</dt><dd>{{ trail.elevationGainFt.toLocaleString() }} ft</dd></template>
          <template v-if="trail.permitType"><dt>Permit</dt><dd>{{ trail.permitType }}</dd></template>
          <template v-if="trail.permitLink || trail.permitLinkText">
            <dt>Permit page</dt>
            <dd><a v-if="trail.permitLink" :href="trail.permitLink" target="_blank" rel="noopener">{{ trail.permitLinkText || 'Open permit page' }}</a><span v-else>{{ trail.permitLinkText }}</span></dd>
          </template>
          <template v-if="trail.planningLink || trail.planningLinkText">
            <dt>Planning page</dt>
            <dd><a v-if="trail.planningLink" :href="trail.planningLink" target="_blank" rel="noopener">{{ trail.planningLinkText || 'Open planning page' }}</a><span v-else>{{ trail.planningLinkText }}</span></dd>
          </template>
          <template v-if="trail.sourceLink">
            <dt>AllTrails</dt>
            <dd><a :href="trail.sourceLink" target="_blank" rel="noopener">Open the trail page</a></dd>
          </template>
          <template v-if="trail.trailhead"><dt>Trailhead</dt><dd>{{ trail.trailhead }}</dd></template>
          <template v-if="trail.driveTime"><dt>Drive time</dt><dd>{{ trail.driveTime }}</dd></template>
          <template v-if="trail.tags"><dt>Tags/season</dt><dd>{{ trail.tags }}</dd></template>
          <template v-if="trail.importedStatus"><dt>From the sheet</dt><dd class="muted">Status was "{{ trail.importedStatus.replace(/\s+/g, ' ') }}"</dd></template>
        </dl>
        <p v-if="trail.notes" style="white-space: pre-wrap; margin-bottom: 0"><strong>Notes:</strong> {{ trail.notes }}</p>
      </div>

      <div v-if="!editing" style="display:flex; gap:8px; flex-wrap:wrap">
        <NuxtLink class="btn" :to="`/plan?trail=${trail.id}`">Plan a trip here</NuxtLink>
        <button class="btn secondary" @click="startEdit">Edit trail</button>
        <button class="btn danger" @click="onDelete">Delete</button>
      </div>

      <div v-if="trail.status === 'completed' && trail.importedStatus && !tripsHere.length" class="notice">
        Your spreadsheet marked this completed ("{{ trail.importedStatus.replace(/\s+/g, ' ') }}") but it has no trip record yet.
        <p style="margin-bottom:0">
          <button class="btn small" @click="convertToTrip">Turn it into a recorded trip</button>
        </p>
      </div>

      <div v-if="tripsHere.length" class="card">
        <h2>Trips on this trail</h2>
        <NuxtLink v-for="tr in tripsHere" :key="tr.id" :to="`/trips/${tr.id}`" class="trail-item">
          <span class="name">{{ tr.name }}</span>
          <span :class="`badge ${tr.status === 'completed' ? 'completed' : tr.status === 'planned' ? 'planned' : 'idea'}`" style="margin-left:8px">{{ TRIP_STATUS_LABELS[tr.status] }}</span>
          <span v-if="tr.rating" class="muted small" style="margin-left:8px">{{ '★'.repeat(tr.rating) }}</span>
          <div class="facts">{{ tr.status === 'planned' ? fmtPlannedRange(tr.plannedStart, tr.days.length) : (tr.actualStart || '') }}</div>
        </NuxtLink>
      </div>

      <div v-else class="card">
        <TrailForm v-if="draft" v-model="draft" @save="onSave">
          <template #actions>
            <div style="display:flex; gap:8px">
              <button class="btn" type="submit">Save changes</button>
              <button class="btn secondary" type="button" @click="editing = false">Cancel</button>
            </div>
          </template>
        </TrailForm>
      </div>

      <div v-if="trail.sources.length" class="card">
        <h2>Where this came from</h2>
        <p v-for="(s, i) in trail.sources" :key="i" class="small muted" style="margin:4px 0">
          "{{ s.file }}", sheet "{{ s.sheet }}", row {{ s.row }} — brought in {{ new Date(s.importedAt).toLocaleDateString() }}
        </p>
      </div>
    </template>
  </div>
</template>
