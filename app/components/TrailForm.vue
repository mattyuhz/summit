<script setup lang="ts">
import { type Trail } from '~/utils/types'

const props = defineProps<{ modelValue: Trail }>()
const emit = defineEmits<{ (e: 'update:modelValue', value: Trail): void; (e: 'save'): void }>()

const t = computed({
  get: () => props.modelValue,
  set: (v) => emit('update:modelValue', v),
})

function set<K extends keyof Trail>(field: K, value: Trail[K]) {
  emit('update:modelValue', { ...props.modelValue, [field]: value })
}

const milesText = computed({
  get: () => t.value.estMiles == null ? '' : String(t.value.estMiles),
  set: (v: string) => {
    const n = Number(v)
    set('estMiles', v.trim() === '' || !Number.isFinite(n) ? null : n)
  },
})
const daysMinText = computed({
  get: () => t.value.estDaysMin == null ? '' : String(t.value.estDaysMin),
  set: (v: string) => {
    const n = Number(v)
    set('estDaysMin', v.trim() === '' || !Number.isFinite(n) ? null : n)
  },
})
const daysMaxText = computed({
  get: () => t.value.estDaysMax == null ? '' : String(t.value.estDaysMax),
  set: (v: string) => {
    const n = Number(v)
    set('estDaysMax', v.trim() === '' || !Number.isFinite(n) ? null : n)
  },
})
</script>

<template>
  <form @submit.prevent="emit('save')">
    <div class="form-grid">
      <label class="field" style="grid-column: 1 / -1">
        <span>Trail name</span>
        <input :value="t.name" type="text" required @input="set('name', ($event.target as HTMLInputElement).value)">
      </label>
      <label class="field">
        <span>State or region</span>
        <input :value="t.stateRegion" type="text" placeholder="California" @input="set('stateRegion', ($event.target as HTMLInputElement).value)">
      </label>
      <label class="field">
        <span>Location or park</span>
        <input :value="t.location" type="text" placeholder="Yosemite NP" @input="set('location', ($event.target as HTMLInputElement).value)">
      </label>
      <label class="field">
        <span>Miles (estimated)</span>
        <input v-model="milesText" type="number" step="0.1" min="0" inputmode="decimal">
      </label>
      <label class="field">
        <span>Days (from – to)</span>
        <div style="display:flex; gap:8px">
          <input v-model="daysMinText" type="number" min="0" inputmode="numeric" aria-label="Days, at least">
          <input v-model="daysMaxText" type="number" min="0" inputmode="numeric" aria-label="Days, at most">
        </div>
      </label>
      <label class="field">
        <span>Elevation gain (feet)</span>
        <input
          type="number" step="50" min="0" inputmode="numeric"
          :value="t.elevationGainFt ?? ''"
          @input="set('elevationGainFt', ($event.target as HTMLInputElement).value === '' ? null : Number(($event.target as HTMLInputElement).value))"
        >
      </label>
      <label class="field">
        <span>Hiking time (hours) <span class="muted">(estimated from miles + climb when blank)</span></span>
        <input
          type="number" step="0.5" min="0" inputmode="decimal"
          :value="t.estMinutes == null ? '' : Math.round(t.estMinutes / 6) / 10"
          @input="set('estMinutes', ($event.target as HTMLInputElement).value === '' ? null : Math.round(Number(($event.target as HTMLInputElement).value) * 60))"
        >
      </label>
      <label class="field">
        <span>Status</span>
        <select :value="t.status" @change="set('status', ($event.target as HTMLSelectElement).value as Trail['status'])">
          <option value="idea">Idea</option>
          <option value="planned">Planned</option>
          <option value="completed">Completed</option>
        </select>
      </label>
      <label class="field">
        <span>Priority</span>
        <select :value="t.priority" @change="set('priority', ($event.target as HTMLSelectElement).value as Trail['priority'])">
          <option value="">No priority</option>
          <option value="now">Now</option>
          <option value="soon">Soon</option>
          <option value="someday">Someday</option>
        </select>
      </label>
      <label class="field">
        <span>Permit type</span>
        <input :value="t.permitType" type="text" placeholder="Lottery, walk-up, none…" @input="set('permitType', ($event.target as HTMLInputElement).value)">
      </label>
      <label class="field">
        <span>Trailhead</span>
        <input :value="t.trailhead" type="text" @input="set('trailhead', ($event.target as HTMLInputElement).value)">
      </label>
      <label class="field">
        <span>Drive time</span>
        <input :value="t.driveTime" type="text" placeholder="3hr 45min" @input="set('driveTime', ($event.target as HTMLInputElement).value)">
      </label>
      <label class="field">
        <span>AllTrails page (web address)</span>
        <input :value="t.sourceLink" type="url" placeholder="https://www.alltrails.com/…" @input="set('sourceLink', ($event.target as HTMLInputElement).value)">
      </label>
      <label class="field">
        <span>Permit page (web address)</span>
        <input :value="t.permitLink" type="url" @input="set('permitLink', ($event.target as HTMLInputElement).value)">
      </label>
      <label class="field">
        <span>Planning page (web address)</span>
        <input :value="t.planningLink" type="url" @input="set('planningLink', ($event.target as HTMLInputElement).value)">
      </label>
      <label class="field" style="grid-column: 1 / -1">
        <span>Notes</span>
        <textarea :value="t.notes" @input="set('notes', ($event.target as HTMLTextAreaElement).value)" />
      </label>
      <label class="field" style="grid-column: 1 / -1">
        <span>Tags or season notes</span>
        <input :value="t.tags" type="text" placeholder="late summer, snow-free by July…" @input="set('tags', ($event.target as HTMLInputElement).value)">
      </label>
    </div>
    <slot name="actions">
      <button class="btn" type="submit">Save trail</button>
    </slot>
  </form>
</template>
