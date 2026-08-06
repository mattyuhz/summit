import { describe, expect, it } from 'vitest'
import { checkBackup, makeBackup, trailsToCsv } from '../app/utils/backup'
import { newDay, newSegment, newTrail, newTrip } from '../app/utils/types'

describe('backup and restore', () => {
  it('round-trips trails and trips through a backup file', () => {
    const trails = [
      newTrail({ name: 'Lost Coast Trail', estMiles: 25.3, sourceLink: 'https://www.alltrails.com/x', flags: ['check dates'] }),
      newTrail({ name: 'Four Pass Loop', stateRegion: 'Colorado' }),
    ]
    const day = newDay()
    day.segments.push(newSegment({ trailId: trails[0]!.id, name: 'Lost Coast Trail', miles: 8.2, gainFt: 423 }))
    const trips = [newTrip({ name: 'Lost Coast weekend', days: [day], plannedStart: '2026-08-14', rating: 5, favorite: true })]
    const text = JSON.stringify(makeBackup(trails, trips, []))
    const check = checkBackup(text)
    expect(check.ok).toBe(true)
    expect(check.backup!.trails).toHaveLength(2)
    expect(check.backup!.trails[0]).toEqual(trails[0])
    expect(check.backup!.trips[0]).toEqual(trips[0])
  })

  it('still reads version 1 backups made before trips existed', () => {
    const v1 = {
      app: 'summit',
      formatVersion: 1,
      exportedAt: '2026-08-06T00:00:00Z',
      trails: [(({ elevationGainFt, estMinutes, ...rest }) => rest)(newTrail({ name: 'Old Trail' })) as any],
      importLogs: [],
    }
    const check = checkBackup(JSON.stringify(v1))
    expect(check.ok).toBe(true)
    expect(check.backup!.trips).toEqual([])
    expect(check.backup!.trails[0]!.name).toBe('Old Trail')
    expect(check.backup!.trails[0]!.elevationGainFt).toBeNull()
  })

  it('turns down files that are not backups, with a plain explanation', () => {
    expect(checkBackup('not json at all').ok).toBe(false)
    expect(checkBackup('{"some":"other file"}').problem).toContain("doesn't look like a Summit backup")
  })

  it('explains newer-version backups instead of failing silently', () => {
    const future = JSON.stringify({ app: 'summit', formatVersion: 99, exportedAt: '', trails: [] })
    const check = checkBackup(future)
    expect(check.ok).toBe(false)
    expect(check.problem).toContain('newer version')
  })
})

describe('CSV export', () => {
  it('writes a spreadsheet-friendly file with the familiar columns', () => {
    const trails = [newTrail({ name: 'Trail, with a comma', estMiles: 10, permitLink: 'https://example.com' })]
    const csv = trailsToCsv(trails)
    const lines = csv.split(/\r?\n/)
    expect(lines[0]).toContain('Trail')
    expect(lines[0]).toContain('Permit Link')
    expect(lines[1]).toContain('"Trail, with a comma"')
  })
})
