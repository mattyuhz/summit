/**
 * The live numbers for the planning screen.
 * Time estimates use the common hiking-pace rule: 3 miles per hour,
 * plus an hour for every 2,000 feet of climb.
 */
import type { Trip, TripDay, TripSegment } from './types'

export function estimateMinutes(miles: number | null, gainFt: number | null): number | null {
  if (miles == null && gainFt == null) return null
  const fromDistance = (miles ?? 0) * 20 // 3 mph -> 20 min per mile
  const fromClimb = (gainFt ?? 0) * 0.03 // 2,000 ft -> 60 min
  return Math.round(fromDistance + fromClimb)
}

export function segmentMinutes(s: TripSegment): number | null {
  if (s.minutes != null) return s.minutes
  return estimateMinutes(s.miles, s.gainFt)
}

export interface Totals {
  miles: number
  gainFt: number
  minutes: number
  /** True when at least one segment contributed to the corresponding total. */
  hasMiles: boolean
  hasGain: boolean
  hasTime: boolean
}

export function dayTotals(day: TripDay): Totals {
  const t: Totals = { miles: 0, gainFt: 0, minutes: 0, hasMiles: false, hasGain: false, hasTime: false }
  for (const s of day.segments) {
    if (s.miles != null) { t.miles += s.miles; t.hasMiles = true }
    if (s.gainFt != null) { t.gainFt += s.gainFt; t.hasGain = true }
    const m = segmentMinutes(s)
    if (m != null) { t.minutes += m; t.hasTime = true }
  }
  return t
}

export function tripTotals(trip: Pick<Trip, 'days'>): Totals {
  const t: Totals = { miles: 0, gainFt: 0, minutes: 0, hasMiles: false, hasGain: false, hasTime: false }
  for (const day of trip.days) {
    const d = dayTotals(day)
    t.miles += d.miles
    t.gainFt += d.gainFt
    t.minutes += d.minutes
    t.hasMiles ||= d.hasMiles
    t.hasGain ||= d.hasGain
    t.hasTime ||= d.hasTime
  }
  return t
}

export function fmtMiles(miles: number): string {
  return (Math.round(miles * 10) / 10).toLocaleString()
}

export function fmtGain(gainFt: number): string {
  return Math.round(gainFt).toLocaleString()
}

export function fmtDuration(minutes: number): string {
  const h = Math.floor(minutes / 60)
  const m = Math.round(minutes % 60)
  if (h === 0) return `${m}m`
  return m === 0 ? `${h}h` : `${h}h ${m}m`
}

/** "Aug 14–16" from a start date and a number of days. */
export function fmtPlannedRange(startYmd: string, dayCount: number): string {
  if (!startYmd) return ''
  const start = new Date(startYmd + 'T00:00:00')
  if (Number.isNaN(start.getTime())) return ''
  const end = new Date(start)
  end.setDate(start.getDate() + Math.max(0, dayCount - 1))
  const fmt = (d: Date, withMonth: boolean) =>
    (withMonth ? d.toLocaleDateString(undefined, { month: 'short' }) + ' ' : '') + d.getDate()
  if (dayCount <= 1) return `${fmt(start, true)}, ${start.getFullYear()}`
  const sameMonth = start.getMonth() === end.getMonth()
  return `${fmt(start, true)}–${fmt(end, !sameMonth)}, ${end.getFullYear()}`
}
