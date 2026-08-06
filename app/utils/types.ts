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
  /** Total climb in feet, when known. */
  elevationGainFt: number | null
  /** Estimated hiking time in minutes, when known. */
  estMinutes: number | null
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
    elevationGainFt: null,
    estMinutes: null,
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

/* ---------- Trips ---------- */

export type TripStatus = 'planned' | 'completed' | 'cancelled' | 'skipped'

export const TRIP_STATUS_LABELS: Record<TripStatus, string> = {
  planned: 'Planned',
  completed: 'Completed',
  cancelled: 'Cancelled',
  skipped: 'Skipped',
}

/**
 * One leg of a day: usually a trail from the library, copied at add-time so
 * the plan keeps its history even if the trail is edited later.
 */
export interface TripSegment {
  id: string
  trailId: string | null
  name: string
  miles: number | null
  gainFt: number | null
  /** Manual time override; when null the time is estimated from miles + gain. */
  minutes: number | null
  note: string
}

export interface TripDay {
  id: string
  segments: TripSegment[]
}

export interface Trip {
  id: string
  name: string
  status: TripStatus
  days: TripDay[]
  /** Planned start date, YYYY-MM-DD; the end date follows from the day count. */
  plannedStart: string
  actualStart: string
  actualEnd: string
  actualMiles: number | null
  actualDays: number | null
  /** 1–5 stars. */
  rating: number | null
  /** Optional exact rank against other trips. */
  rank: number | null
  favorite: boolean
  notes: string
  /** Link to this trip's packing list (e.g. on mahonia.app). */
  packListUrl: string
  createdAt: string
  updatedAt: string
}

export function newSegment(partial: Partial<TripSegment> = {}): TripSegment {
  return {
    id: crypto.randomUUID(),
    trailId: null,
    name: '',
    miles: null,
    gainFt: null,
    minutes: null,
    note: '',
    ...partial,
  }
}

export function newDay(): TripDay {
  return { id: crypto.randomUUID(), segments: [] }
}

export function newTrip(partial: Partial<Trip> = {}): Trip {
  const now = new Date().toISOString()
  return {
    id: crypto.randomUUID(),
    name: '',
    status: 'planned',
    days: [newDay()],
    plannedStart: '',
    actualStart: '',
    actualEnd: '',
    actualMiles: null,
    actualDays: null,
    rating: null,
    rank: null,
    favorite: false,
    notes: '',
    packListUrl: '',
    createdAt: now,
    updatedAt: now,
    ...partial,
  }
}
