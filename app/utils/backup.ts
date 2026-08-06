/**
 * Backup, restore, and CSV export.
 * The backup is one JSON file with a version number so future versions of the
 * app can still read old backups.
 */
import { z } from 'zod'
import Papa from 'papaparse'
import type { ImportLogEntry, Trail } from './types'

export const BACKUP_VERSION = 1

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
  importLogs: z.array(importLogSchema).default([]),
})

export type Backup = z.infer<typeof backupSchema>

export function makeBackup(trails: Trail[], importLogs: ImportLogEntry[]): Backup {
  return {
    app: 'summit',
    formatVersion: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    trails,
    importLogs,
  }
}

export interface RestoreCheck {
  ok: boolean
  backup: Backup | null
  problem: string
}

/** Check a backup file before anything is replaced. */
export function checkBackup(jsonText: string): RestoreCheck {
  let data: unknown
  try {
    data = JSON.parse(jsonText)
  } catch {
    return { ok: false, backup: null, problem: 'This file isn\'t readable as a backup. It should be a .json file downloaded from the Backup page.' }
  }
  const result = backupSchema.safeParse(data)
  if (!result.success) {
    const anyData = data as any
    if (anyData && anyData.app === 'summit' && anyData.formatVersion !== BACKUP_VERSION) {
      return { ok: false, backup: null, problem: `This backup was made by a different version of Summit (version ${anyData.formatVersion}). This version reads backups of version ${BACKUP_VERSION}.` }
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
