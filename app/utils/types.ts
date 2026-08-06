export type TrailStatus = 'idea' | 'planned' | 'completed'
export type TrailPriority = '' | 'now' | 'soon' | 'someday'

export const STATUS_LABELS: Record<TrailStatus, string> = {
  idea: 'Idea',
  planned: 'Planned',
  completed: 'Completed',
}

export const PRIORITY_LABELS: Record<Exclude<TrailPriority, ''>, string> = {
  now: 'Now',
  soon: 'Soon',
  someday: 'Someday',
}

/** Where an imported value came from, kept so an import can be traced. */
export interface TrailSource {
  file: string
  sheet: string
  row: number
  importedAt: string
  /** The original cell text for every column, exactly as it appeared. */
  raw: Record<string, string>
}

export interface Trail {
  id: string
  name: string
  stateRegion: string
  location: string
  /** Parsed number of miles, when the sheet value was clear. */
  estMiles: number | null
  /** The original miles text, e.g. "37mi". */
  estMilesText: string
  estDaysMin: number | null
  estDaysMax: number | null
  estDaysText: string
  permitType: string
  permitLink: string
  permitLinkText: string
  planningLink: string
  planningLinkText: string
  /** AllTrails or other source page for the trail itself. */
  sourceLink: string
  trailhead: string
  driveTime: string
  notes: string
  priority: TrailPriority
  tags: string
  status: TrailStatus
  /** Raw status text from the spreadsheet, e.g. "Completed\n07/24-25/26". */
  importedStatus: string
  /** Plain-language notes about values that need a second look. */
  flags: string[]
  sources: TrailSource[]
  createdAt: string
  updatedAt: string
}

export interface ImportLogEntry {
  id: string
  when: string
  file: string
  added: number
  updated: number
  skipped: number
  flagged: number
}

export function newTrail(partial: Partial<Trail> = {}): Trail {
  const now = new Date().toISOString()
  return {
    id: crypto.randomUUID(),
    name: '',
    stateRegion: '',
    location: '',
    estMiles: null,
    estMilesText: '',
    estDaysMin: null,
    estDaysMax: null,
    estDaysText: '',
    permitType: '',
    permitLink: '',
    permitLinkText: '',
    planningLink: '',
    planningLinkText: '',
    sourceLink: '',
    trailhead: '',
    driveTime: '',
    notes: '',
    priority: '',
    tags: '',
    status: 'idea',
    importedStatus: '',
    flags: [],
    sources: [],
    createdAt: now,
    updatedAt: now,
    ...partial,
  }
}

/** Normalized key used to spot the same trail written slightly differently. */
export function trailKey(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
}
