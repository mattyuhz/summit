import { describe, expect, it } from 'vitest'
import { dayTotals, estimateMinutes, fmtDuration, fmtPlannedRange, segmentMinutes, tripTotals } from '../app/utils/tripmath'
import { newDay, newSegment } from '../app/utils/types'

describe('time estimates', () => {
  it('uses the hiking-pace rule: 3 mph plus an hour per 2,000 ft of climb', () => {
    expect(estimateMinutes(9, 2000)).toBe(9 * 20 + 60)
    expect(estimateMinutes(3, null)).toBe(60)
    expect(estimateMinutes(null, null)).toBeNull()
  })
  it('lets a manual time override the estimate', () => {
    const s = newSegment({ miles: 6, gainFt: 1000, minutes: 90 })
    expect(segmentMinutes(s)).toBe(90)
    s.minutes = null
    expect(segmentMinutes(s)).toBe(150)
  })
})

describe('totals', () => {
  it('adds a day up and knows which numbers are real', () => {
    const day = newDay()
    day.segments.push(newSegment({ miles: 8.2, gainFt: 423 }))
    day.segments.push(newSegment({ miles: 3.1, gainFt: null }))
    const t = dayTotals(day)
    expect(t.miles).toBeCloseTo(11.3)
    expect(t.gainFt).toBe(423)
    expect(t.hasMiles).toBe(true)
    expect(t.hasGain).toBe(true)
  })
  it('adds days into a trip total', () => {
    const d1 = newDay()
    d1.segments.push(newSegment({ miles: 10, gainFt: 1000 }))
    const d2 = newDay()
    d2.segments.push(newSegment({ miles: 5, gainFt: 500 }))
    const t = tripTotals({ days: [d1, d2] })
    expect(t.miles).toBe(15)
    expect(t.gainFt).toBe(1500)
    expect(t.minutes).toBe((10 * 20 + 30) + (5 * 20 + 15))
  })
  it('keeps an empty plan quietly at zero', () => {
    const t = tripTotals({ days: [newDay()] })
    expect(t.hasMiles).toBe(false)
    expect(t.hasTime).toBe(false)
  })
})

describe('formatting', () => {
  it('writes durations the way people say them', () => {
    expect(fmtDuration(400)).toBe('6h 40m')
    expect(fmtDuration(120)).toBe('2h')
    expect(fmtDuration(45)).toBe('45m')
  })
  it('writes planned date ranges from a start date and day count', () => {
    expect(fmtPlannedRange('2026-08-14', 3)).toBe('Aug 14–16, 2026')
    expect(fmtPlannedRange('2026-08-30', 3)).toBe('Aug 30–Sep 1, 2026')
    expect(fmtPlannedRange('2026-08-08', 1)).toBe('Aug 8, 2026')
    expect(fmtPlannedRange('', 2)).toBe('')
  })
})
