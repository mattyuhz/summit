import { describe, expect, it } from 'vitest'
import { isSectionHeading, parseDays, parseMiles, parseStatus, regionLabel } from '../app/utils/normalize'

describe('parseMiles', () => {
  it('reads plain numbers and numbers stored as text', () => {
    expect(parseMiles('60.5').miles).toBe(60.5)
    expect(parseMiles('48').miles).toBe(48)
  })
  it('reads values with a mi suffix, like the real sheet', () => {
    expect(parseMiles('37mi').miles).toBe(37)
    expect(parseMiles('167.7mi').miles).toBe(167.7)
    expect(parseMiles('14.7 mi').miles).toBe(14.7)
  })
  it('leaves blanks blank without complaining', () => {
    expect(parseMiles('')).toEqual({ miles: null, flag: null })
  })
  it('flags values it cannot read instead of guessing', () => {
    const r = parseMiles('tbd')
    expect(r.miles).toBeNull()
    expect(r.flag).toContain('tbd')
  })
})

describe('parseDays', () => {
  it('reads single days and ranges', () => {
    expect(parseDays('7')).toMatchObject({ min: 7, max: 7 })
    expect(parseDays('5-6')).toMatchObject({ min: 5, max: 6 })
    expect(parseDays('8-10')).toMatchObject({ min: 8, max: 10 })
  })
  it('reads the messier real values', () => {
    expect(parseDays('1 ')).toMatchObject({ min: 1, max: 1 })
    expect(parseDays('1 or 2')).toMatchObject({ min: 1, max: 2 })
    expect(parseDays('2-3 weeks')).toMatchObject({ min: 14, max: 21 })
  })
  it('flags what it cannot read', () => {
    const r = parseDays('ask ranger')
    expect(r.min).toBeNull()
    expect(r.flag).toBeTruthy()
  })
})

describe('parseStatus', () => {
  it('treats blank as an idea', () => {
    expect(parseStatus('')).toMatchObject({ status: 'idea', flag: null })
  })
  it('reads a plain completed', () => {
    expect(parseStatus('Completed')).toMatchObject({ status: 'completed', flag: null })
  })
  it('flags the real multi-line completed-with-dates value instead of guessing the date', () => {
    const r = parseStatus('Completed\n07/24-25/26')
    expect(r.status).toBe('completed')
    expect(r.flag).toContain('07/24-25/26')
  })
})

describe('section headings', () => {
  it('recognizes state banners', () => {
    expect(isSectionHeading('CALIFORNIA')).toBe(true)
    expect(isSectionHeading('WASHINGTON')).toBe(true)
    expect(regionLabel('CALIFORNIA')).toBe('California')
  })
  it('does not mistake trail names or headers for sections', () => {
    expect(isSectionHeading('Lost Coast Trail')).toBe(false)
    expect(isSectionHeading('Status')).toBe(false)
    expect(isSectionHeading('')).toBe(false)
  })
})
