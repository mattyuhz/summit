<script setup lang="ts">
import { checkBackup, makeBackup, trailsToCsv, type Backup } from '~/utils/backup'
import { importLogStore, settingsStore, trailStore, tripStore } from '~/utils/db'
import { parseCsv, parseXlsx, type ImportPreview } from '~/utils/importer'
import type { ImportLogEntry } from '~/utils/types'

const { trails, refresh } = useTrails()
const { refresh: refreshTrips } = useTrips()

const preview = ref<ImportPreview | null>(null)
const parsing = ref(false)
const parseProblem = ref('')
const importDone = ref('')
const logs = ref<ImportLogEntry[]>([])
const lastBackup = ref('')
const keptSafe = ref<boolean | null>(null)

const restoreCheck = ref<{ backup: Backup | null; problem: string } | null>(null)
const restoreDone = ref('')

onMounted(async () => {
  logs.value = await importLogStore.list()
  lastBackup.value = await settingsStore.get('lastBackupAt')
  try { keptSafe.value = (await navigator.storage?.persisted?.()) ?? null } catch { keptSafe.value = null }
})

// ---------- Import ----------
async function onFile(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  parsing.value = true
  parseProblem.value = ''
  importDone.value = ''
  preview.value = null
  try {
    if (/\.(xlsx|xlsm)$/i.test(file.name)) {
      preview.value = await parseXlsx(await file.arrayBuffer(), file.name, trails.value)
    } else if (/\.csv$/i.test(file.name)) {
      preview.value = parseCsv(await file.text(), file.name, trails.value)
    } else {
      parseProblem.value = 'Please choose the .xlsx file exported from Google Sheets (or a .csv copy).'
    }
    if (preview.value && !preview.value.rows.length && !parseProblem.value) {
      parseProblem.value = 'No trail rows were found in that file.'
    }
  } catch (err) {
    parseProblem.value = 'Something went wrong reading that file. Make sure it\'s the exported copy of your sheet, then try again.'
    console.error(err)
  } finally {
    parsing.value = false
  }
}

const counts = computed(() => {
  const rows = preview.value?.rows ?? []
  return {
    add: rows.filter((r) => r.action === 'new').length,
    update: rows.filter((r) => r.action === 'update').length,
    skip: rows.filter((r) => r.action === 'skip').length,
    flagged: rows.filter((r) => r.flags.length && r.action !== 'skip').length,
  }
})

async function applyImport() {
  const p = preview.value
  if (!p) return
  const now = new Date().toISOString()
  let added = 0
  let updated = 0
  for (const row of p.rows) {
    if (row.action === 'skip') continue
    row.trail.flags = row.flags
    if (row.action === 'update' && row.matchesTrailId) {
      const existing = await trailStore.get(row.matchesTrailId)
      if (existing) {
        const merged = { ...existing }
        for (const [k, v] of Object.entries(row.trail)) {
          if (k === 'id' || k === 'createdAt' || k === 'sources' || k === 'flags') continue
          // A file without a Status column must not reset a trail's status:
          // 'idea' is only the parser's default, not something the file said.
          if (k === 'status' && !row.raw.status) continue
          if (v !== '' && v !== null && !(Array.isArray(v) && v.length === 0)) (merged as any)[k] = v
        }
        merged.sources = [...existing.sources, ...row.trail.sources]
        merged.flags = [...new Set([...existing.flags, ...row.flags])]
        await trailStore.put(merged)
        updated++
        continue
      }
    }
    await trailStore.put(row.trail)
    added++
  }
  const entry: ImportLogEntry = {
    id: crypto.randomUUID(),
    when: now,
    file: p.fileName,
    added,
    updated,
    skipped: counts.value.skip,
    flagged: counts.value.flagged,
  }
  await importLogStore.add(entry)
  logs.value = await importLogStore.list()
  await refresh()
  importDone.value = `Done. ${added} trail${added === 1 ? '' : 's'} added` +
    (updated ? `, ${updated} updated` : '') +
    (counts.value.skip ? `, ${counts.value.skip} skipped` : '') +
    (counts.value.flagged ? `. ${counts.value.flagged} kept a note to double-check.` : '.')
  preview.value = null
}

// ---------- Backup ----------
function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  URL.revokeObjectURL(url)
}

async function downloadBackup() {
  const backup = makeBackup(await trailStore.list(), await tripStore.list(), await importLogStore.list())
  const day = new Date().toISOString().slice(0, 10)
  download(`summit-backup-${day}.json`, JSON.stringify(backup, null, 2), 'application/json')
  await settingsStore.set('lastBackupAt', new Date().toISOString())
  lastBackup.value = new Date().toISOString()
}

async function downloadCsv() {
  const day = new Date().toISOString().slice(0, 10)
  download(`summit-trails-${day}.csv`, trailsToCsv(await trailStore.list()), 'text/csv')
}

async function onRestoreFile(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  restoreDone.value = ''
  if (!file) return
  const result = checkBackup(await file.text())
  restoreCheck.value = { backup: result.backup, problem: result.problem }
}

async function applyRestore() {
  const b = restoreCheck.value?.backup
  if (!b) return
  await trailStore.replaceAll(b.trails)
  await tripStore.replaceAll(b.trips as any)
  await importLogStore.replaceAll(b.importLogs)
  await refresh()
  await refreshTrips()
  logs.value = await importLogStore.list()
  restoreCheck.value = null
  restoreDone.value = `Restored ${b.trails.length} trails and ${b.trips.length} trips from the backup made ${new Date(b.exportedAt).toLocaleDateString()}.`
}
</script>

<template>
  <div>
    <h1>Import &amp; Backup</h1>

    <!-- ---------- Import ---------- -->
    <div class="card">
      <h2>Bring in your spreadsheet</h2>
      <p class="muted">
        Use the <strong>.xlsx</strong> copy exported from Google Sheets — it keeps the links hidden
        behind your trail names. Nothing is saved until you check the preview and confirm.
        Your original sheet is never changed.
      </p>
      <label class="btn" style="cursor:pointer">
        Choose the spreadsheet file
        <input type="file" accept=".xlsx,.xlsm,.csv" style="display:none" @change="onFile">
      </label>
      <p v-if="parsing" class="muted">Reading the file…</p>
      <p v-if="parseProblem" class="notice">{{ parseProblem }}</p>
      <p v-if="importDone" class="notice ok">{{ importDone }}</p>
    </div>

    <!-- ---------- Preview ---------- -->
    <div v-if="preview" class="card">
      <h2>Check before saving</h2>
      <div class="summary-chips">
        <span class="chip">{{ counts.add }} new</span>
        <span class="chip">{{ counts.update }} already in your list</span>
        <span class="chip">{{ counts.skip }} will be skipped</span>
        <span class="chip">{{ counts.flagged }} need a look</span>
      </div>
      <p v-for="n in preview.notes" :key="n" class="muted small">{{ n }}</p>
      <p v-if="preview.skippedSheets.length" class="muted small">
        Sheets without trail columns were left alone: {{ preview.skippedSheets.join(', ') }}.
      </p>

      <div class="preview-table-wrap">
        <table class="preview">
          <thead>
            <tr>
              <th scope="col">Trail</th>
              <th scope="col">Where</th>
              <th scope="col">Miles</th>
              <th scope="col">Days</th>
              <th scope="col">What happens</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in preview.rows" :key="row.key" :class="{ flagged: row.flags.length && row.action !== 'skip', skipped: row.action === 'skip' }">
              <td>
                <strong>{{ row.trail.name }}</strong>
                <div v-if="row.trail.sourceLink" class="small muted">has an AllTrails link</div>
                <div v-if="row.mergedFrom.length" class="small muted">combined with {{ row.mergedFrom.join(', ') }}</div>
                <div v-for="f in row.flags" :key="f" class="flag-note">{{ f }}</div>
              </td>
              <td>{{ [row.trail.stateRegion, row.trail.location].filter(Boolean).join(' · ') }}</td>
              <td>
                <template v-if="row.flags.some((f) => f.includes('miles'))">
                  <input
                    type="number" step="0.1" min="0" style="width:90px"
                    :value="row.trail.estMiles ?? ''"
                    :aria-label="`Corrected miles for ${row.trail.name}`"
                    @input="row.trail.estMiles = ($event.target as HTMLInputElement).value === '' ? null : Number(($event.target as HTMLInputElement).value)"
                  >
                  <div class="small muted">sheet says "{{ row.trail.estMilesText }}"</div>
                </template>
                <template v-else>{{ row.trail.estMiles ?? row.trail.estMilesText }}</template>
              </td>
              <td>
                <template v-if="row.flags.some((f) => f.includes('days'))">
                  <div style="display:flex; gap:4px">
                    <input
                      type="number" min="0" style="width:64px"
                      :value="row.trail.estDaysMin ?? ''"
                      :aria-label="`Corrected days (at least) for ${row.trail.name}`"
                      @input="row.trail.estDaysMin = ($event.target as HTMLInputElement).value === '' ? null : Number(($event.target as HTMLInputElement).value)"
                    >
                    <input
                      type="number" min="0" style="width:64px"
                      :value="row.trail.estDaysMax ?? ''"
                      :aria-label="`Corrected days (at most) for ${row.trail.name}`"
                      @input="row.trail.estDaysMax = ($event.target as HTMLInputElement).value === '' ? null : Number(($event.target as HTMLInputElement).value)"
                    >
                  </div>
                  <div class="small muted">sheet says "{{ row.trail.estDaysText }}"</div>
                </template>
                <template v-else>
                  {{ row.trail.estDaysMin == null ? row.trail.estDaysText : (row.trail.estDaysMin === row.trail.estDaysMax ? row.trail.estDaysMin : `${row.trail.estDaysMin}–${row.trail.estDaysMax}`) }}
                </template>
              </td>
              <td>
                <select v-model="row.action" :aria-label="`What happens to ${row.trail.name}`">
                  <option value="new">Add as new</option>
                  <option v-if="row.matchesTrailId" value="update">Update "{{ row.matchesTrailName }}"</option>
                  <option value="skip">Skip</option>
                </select>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p style="margin-top:12px">
        <button class="btn" @click="applyImport">Save these trails</button>
        &nbsp;
        <button class="btn secondary" @click="preview = null">Cancel</button>
      </p>
    </div>

    <!-- ---------- Backup ---------- -->
    <div class="card">
      <h2>Backup</h2>
      <p class="muted">
        Your trails live only in this browser, on this device.
        <template v-if="keptSafe === true"> The browser has agreed to hold onto them, but a backup file is still the safe copy.</template>
        A backup is one small file you can keep in Drive, email to yourself, or use to move to another device.
      </p>
      <p v-if="lastBackup" class="small muted">Last backup: {{ new Date(lastBackup).toLocaleString() }}</p>
      <p v-else-if="trails.length" class="small muted">No backup downloaded yet.</p>
      <div style="display:flex; gap:8px; flex-wrap:wrap">
        <button class="btn" :disabled="!trails.length" @click="downloadBackup">Download a backup</button>
        <button class="btn secondary" :disabled="!trails.length" @click="downloadCsv">Download trails as a spreadsheet (CSV)</button>
      </div>
    </div>

    <!-- ---------- Restore ---------- -->
    <div class="card">
      <h2>Restore from a backup</h2>
      <p class="muted">This replaces everything in the app with what's in the backup file.</p>
      <label class="btn secondary" style="cursor:pointer">
        Choose a backup file
        <input type="file" accept=".json,application/json" style="display:none" @change="onRestoreFile">
      </label>
      <div v-if="restoreCheck">
        <p v-if="restoreCheck.problem" class="notice">{{ restoreCheck.problem }}</p>
        <div v-else-if="restoreCheck.backup" class="notice">
          This backup was made {{ new Date(restoreCheck.backup.exportedAt).toLocaleString() }} and holds
          <strong>{{ restoreCheck.backup.trails.length }} trails and {{ restoreCheck.backup.trips.length }} trips</strong>.
          Restoring will replace everything currently in the app ({{ trails.length }} trails).
          <p style="margin-bottom:0">
            <button class="btn" @click="applyRestore">Yes, replace everything</button>
            &nbsp;
            <button class="btn secondary" @click="restoreCheck = null">Cancel</button>
          </p>
        </div>
      </div>
      <p v-if="restoreDone" class="notice ok">{{ restoreDone }}</p>
    </div>

    <!-- ---------- History ---------- -->
    <div v-if="logs.length" class="card">
      <h2>Past imports</h2>
      <p v-for="l in logs" :key="l.id" class="small muted" style="margin:4px 0">
        {{ new Date(l.when).toLocaleString() }} — "{{ l.file }}": {{ l.added }} added, {{ l.updated }} updated,
        {{ l.skipped }} skipped, {{ l.flagged }} with notes to check.
      </p>
    </div>
  </div>
</template>
