import { describe, expect, it } from 'vitest'
import { checkBackup, makeBackup, trailsToCsv } from '../app/utils/backup'
import { newTrail } from '../app/utils/types'

describe('backup and restore', () => {
  it('round-trips everything through a backup file', () => {
    const trails = [
      newTrail({ name: 'Lost Coast Trail', estMiles: 25.3, sourceLink: 'https://www.alltrails.com/x', flags: ['check dates'] }),
      newTrail({ name: 'Four Pass Loop', stateRegion: 'Colorado' }),
    ]
    const text = JSON.stringify(makeBackup(trails, []))
    const check = checkBackup(text)
    expect(check.ok).toBe(true)
    expect(check.backup!.trails).toHaveLength(2)
    expect(check.backup!.trails[0]).toEqual(trails[0])
  })

  it('turns down files that are not backups, with a plain explanation', () => {
    expect(checkBackup('not json at all').ok).toBe(false)
    expect(checkBackup('{"some":"other file"}').problem).toContain("doesn't look like a Summit backup")
  })

  it('explains version mismatches instead of failing silently', () => {
    const future = JSON.stringify({ app: 'summit', formatVersion: 99, exportedAt: '', trails: [] })
    const check = checkBackup(future)
    expect(check.ok).toBe(false)
    expect(check.problem).toContain('different version')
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
