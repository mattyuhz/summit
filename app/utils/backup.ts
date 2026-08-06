/**
 * Backup, restore, and CSV export.
 * The backup is one JSON file with a version number so future versions of the
 * app can still read old backups.
 */
import { z } from 'zod'
import Papa from 'papaparse'
import type { ImportLogEntry, Trail, Trip } from './types'

export const BACKUP_VERSION = 2

const trailSchema = z.object({
  id: z.string(),
  name: z.string(),
  stateRegion: z.string().default(''),
  location: z.string().default(''),
  estMiles: z.number().nullable().default(null),
  estMilesText: z.string().default(''),
  estDaysMin: z.number().nullable().default(null),
  estDaysMax: z.number().nullable().default(null),
  estDaysText: z.string().default(''),
  permitType: z.string().default(''),
  permitLink: z.string().default(''),
  permitLinkText: z.string().default(''),
  planningLink: z.string().default(''),
  planningLinkText: z.string().default(''),
  sourceLink: z.string().default(''),
  elevationGainFt: z.number().nullable().default(null),
  estMinutes: z.number().nullable().default(null),
  trailhead: z.string().default(''),
  driveTime: z.string().default(''),
  notes: z.string().default(''),
  priority: z.enum(['', 'now', 'soon', 'someday']).default(''),
  tags: z.string().default(''),
  status: z.enum(['idea', 'planned', 'completed']).default('idea'),
  importedStatus: z.string().default(''),
  flags: z.array(z.string()).default([]),
  sources: z.array(z.object({
    file: z.string(),
    sheet: z.string(),
    row: z.number(),
    importedAt: z.string(),
    raw: z.record(z.string(), z.string()),
  })).default([]),
  createdAt: z.string(),
  updatedAt: z.string(),
})

const tripSchema = z.object({
  id: z.string(),
  name: z.string(),
  status: z.enum(['planned', 'completed', 'cancelled', 'skipped']).default('planned'),
  days: z.array(z.object({
    id: z.string(),
    segments: z.array(z.object({
      id: z.string(),
      trailId: z.string().nullable().default(null),
      name: z.string().default(''),
      miles: z.number().nullable().default(null),
      gainFt: z.number().nullable().default(null),
      minutes: z.number().nullable().default(null),
      note: z.string().default(''),
    })).default([]),
  })).default([]),
  plannedStart: z.string().default(''),
  actualStart: z.string().default(''),
  actualEnd: z.string().default(''),
  actualMiles: z.number().nullable().default(null),
  actualDays: z.number().nullable().default(null),
  rating: z.number().nullable().default(null),
  rank: z.number().nullable().default(null),
  favorite: z.boolean().default(false),
  notes: z.string().default(''),
  packListUrl: z.string().default(''),
  createdAt: z.string(),
  updatedAt: z.string(),
})

const importLogSchema = z.object({
  id: z.string(),
  when: z.string(),
  file: z.string(),
  added: z.number(),
  updated: z.number(),
  skipped: z.number(),
  flagged: z.number(),
})

const backupSchema = z.object({
  app: z.literal('summit'),
  formatVersion: z.literal(BACKUP_VERSION),
  exportedAt: z.string(),
  trails: z.array(trailSchema),
  trips: z.array(tripSchema).default([]),
  importLogs: z.array(importLogSchema).default([]),
})

export type Backup = z.infer<typeof backupSchema>

export function makeBackup(trails: Trail[], trips: Trip[], importLogs: ImportLogEntry[]): Backup {
  return {
    app: 'summit',
    formatVersion: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    trails,
    trips,
    importLogs,
  }
}

export interface RestoreCheck {
  ok: boolean
  backup: Backup | null
  problem: string
}

/** Check a backup file before anything is replaced. Older backups are upgraded. */
export function checkBackup(jsonText: string): RestoreCheck {
  let data: unknown
  try {
    data = JSON.parse(jsonText)
  } catch {
    return { ok: false, backup: null, problem: 'This file isn\'t readable as a backup. It should be a .json file downloaded from the Backup page.' }
  }
  const anyData = data as any
  // Version 1 backups (before trips existed) upgrade in place: the trail
  // fields added later all have safe defaults, and trips start empty.
  if (anyData && anyData.app === 'summit' && anyData.formatVersion === 1) {
    anyData.formatVersion = BACKUP_VERSION
    anyData.trips = anyData.trips ?? []
  }
  const result = backupSchema.safeParse(data)
  if (!result.success) {
    if (anyData && anyData.app === 'summit' && anyData.formatVersion !== BACKUP_VERSION) {
      return { ok: false, backup: null, problem: `This backup was made by a newer version of Summit (version ${anyData.formatVersion}). This version reads backups up to version ${BACKUP_VERSION}.` }
    }
    return { ok: false, backup: null, problem: 'This file doesn\'t look like a Summit backup.' }
  }
  return { ok: true, backup: result.data, problem: '' }
}

/** Trails as a spreadsheet-friendly CSV. */
export function trailsToCsv(trails: Trail[]): string {
  const rows = trails.map((t) => ({
    'Trail': t.name,
    'State/Region': t.stateRegion,
    'Location': t.location,
    'Miles (est)': t.estMiles ?? t.estMilesText,
    'Days (est)': t.estDaysMin == null ? t.estDaysText : (t.estDaysMin === t.estDaysMax ? String(t.estDaysMin) : `${t.estDaysMin}-${t.estDaysMax}`),
    'Permit Type': t.permitType,
    'Permit Link': t.permitLink,
    'Planning Link': t.planningLink,
    'AllTrails Link': t.sourceLink,
    'Trailhead': t.trailhead,
    'Drive Time': t.driveTime,
    'Priority': t.priority,
    'Status': t.status,
    'Notes': t.notes,
    'Tags': t.tags,
  }))
  return Papa.unparse(rows)
}
