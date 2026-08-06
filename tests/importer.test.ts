import ExcelJS from 'exceljs'
import { beforeAll, describe, expect, it } from 'vitest'
import { parseCsv, parseXlsx, type ImportPreview } from '../app/utils/importer'
import { newTrail } from '../app/utils/types'

/**
 * Builds a small workbook shaped like the real export:
 *  - a current tracker sheet (Status … Drive Time) with a CALIFORNIA banner,
 *    a blank spacer row, links on the trail-name cells, and messy values;
 *  - an older multi-state sheet with section rows and different columns;
 *  - a wishlist sheet with no trail columns at all.
 */
async function buildFixture(): Promise<ArrayBuffer> {
  const wb = new ExcelJS.Workbook()

  const cur = wb.addWorksheet('California Trail and Backpackin')
  cur.getCell('A1').value = 'CALIFORNIA'
  cur.getRow(2).values = ['Status', 'Trail', 'Location', 'Miles (est)', 'Days (est)', 'Permit Type', 'Permit Link', 'Planning Link', 'Notes', 'Trailhead', 'Drive Time']
  // row 3 left blank on purpose (the real sheet has a spacer row)
  cur.getCell('A4').value = 'Completed\n07/24-25/26'
  cur.getCell('B4').value = { text: 'Lost Coast Trail', hyperlink: 'https://www.alltrails.com/trail/us/california/lost-coast-trail' }
  cur.getCell('C4').value = 'King Range'
  cur.getCell('D4').value = '25.3mi'
  cur.getCell('E4').value = '2-3'
  cur.getCell('F4').value = 'Lottery'
  cur.getCell('G4').value = { text: 'BLM permits - Recreation.gov', hyperlink: 'https://www.recreation.gov/permits/72192' }
  cur.getCell('K4').value = '4hr 5min'

  cur.getCell('B5').value = 'High Sierra Trail'
  cur.getCell('C5').value = 'Sequoia NP'
  cur.getCell('D5').value = '72'
  cur.getCell('E5').value = '6-7'

  cur.getCell('B6').value = 'Mystery Ridge'
  cur.getCell('D6').value = 'tbd'
  cur.getCell('E6').value = '2-3 weeks'

  const old = wb.addWorksheet('Sheet4')
  old.getRow(1).values = ['Trail', 'Location', 'Miles (est)', 'Days (est)', 'Permit Type', 'Permit Link', 'Planning Link', 'Notes', 'Date']
  old.mergeCells('A2:B2')
  old.getCell('A2').value = 'CALIFORNIA'
  old.getCell('A3').value = 'High Sierra Trail'
  old.getCell('B3').value = 'Sequoia'
  old.getCell('G3').value = { text: 'Trip report', hyperlink: 'https://backpackers-review.com/high-sierra' }
  old.mergeCells('A4:B4')
  old.getCell('A4').value = 'COLORADO'
  old.getCell('A5').value = 'Four Pass Loop'
  old.getCell('B5').value = 'Maroon Bells'
  old.getCell('C5').value = '26'
  old.getCell('D5').value = '3-4'

  const wish = wb.addWorksheet('notes on what mich wants')
  wish.getCell('A1').value = 'auto trailhead finder'

  const buf = await wb.xlsx.writeBuffer()
  return buf as unknown as ArrayBuffer
}

let preview: ImportPreview

beforeAll(async () => {
  preview = await parseXlsx(await buildFixture(), 'fixture.xlsx', [])
})

describe('reading the workbook', () => {
  it('imports both trail sheets and leaves the wishlist sheet alone', () => {
    expect(preview.skippedSheets).toContain('notes on what mich wants')
    const names = preview.rows.map((r) => r.trail.name).sort()
    expect(names).toEqual(['Four Pass Loop', 'High Sierra Trail', 'Lost Coast Trail', 'Mystery Ridge'])
  })

  it('combines a trail listed on both sheets into one row, filling blanks from the older sheet', () => {
    const hst = preview.rows.find((r) => r.trail.name === 'High Sierra Trail')!
    expect(hst.mergedFrom.length).toBe(1)
    // planning link only existed on the old sheet
    expect(hst.trail.planningLink).toBe('https://backpackers-review.com/high-sierra')
    // miles came from the current sheet
    expect(hst.trail.estMiles).toBe(72)
    expect(hst.trail.sources.length).toBe(2)
  })

  it('reads the AllTrails link hidden behind the trail name', () => {
    const lct = preview.rows.find((r) => r.trail.name === 'Lost Coast Trail')!
    expect(lct.trail.sourceLink).toContain('alltrails.com')
    expect(lct.trail.permitLink).toContain('recreation.gov')
    expect(lct.trail.permitLinkText).toContain('Recreation.gov')
  })

  it('carries section headings down as the state, across sheets', () => {
    const fpl = preview.rows.find((r) => r.trail.name === 'Four Pass Loop')!
    expect(fpl.trail.stateRegion).toBe('Colorado')
    const lct = preview.rows.find((r) => r.trail.name === 'Lost Coast Trail')!
    expect(lct.trail.stateRegion).toBe('California')
  })

  it('normalizes clear values and flags unclear ones instead of guessing', () => {
    const lct = preview.rows.find((r) => r.trail.name === 'Lost Coast Trail')!
    expect(lct.trail.estMiles).toBe(25.3)
    expect(lct.trail.estDaysMin).toBe(2)
    expect(lct.trail.status).toBe('completed')
    expect(lct.flags.some((f) => f.includes('07/24-25/26'))).toBe(true)

    const mystery = preview.rows.find((r) => r.trail.name === 'Mystery Ridge')!
    expect(mystery.trail.estMiles).toBeNull()
    expect(mystery.flags.some((f) => f.includes('tbd'))).toBe(true)
    expect(mystery.trail.estDaysMin).toBe(14)
    expect(mystery.trail.estDaysMax).toBe(21)
  })

  it('keeps the original cell text so an import can be traced', () => {
    const lct = preview.rows.find((r) => r.trail.name === 'Lost Coast Trail')!
    expect(lct.raw.miles).toBe('25.3mi')
    expect(lct.raw.status).toBe('Completed\n07/24-25/26')
    expect(lct.trail.estMilesText).toBe('25.3mi')
  })

  it('spots trails that are already saved and offers an update instead of a copy', async () => {
    const existing = [newTrail({ name: 'Four Pass Loop' })]
    const p2 = await parseXlsx(await buildFixture(), 'fixture.xlsx', existing)
    const fpl = p2.rows.find((r) => r.trail.name === 'Four Pass Loop')!
    expect(fpl.action).toBe('update')
    expect(fpl.matchesTrailId).toBe(existing[0]!.id)
  })
})

describe('enrichment files', () => {
  it('reads elevation gain, time, and AllTrails link columns and matches saved trails', () => {
    const existing = [newTrail({ name: 'Ridge Lakes', status: 'completed' as const })]
    const csv = [
      'Trail,Elevation gain (ft),Time (hours),AllTrails Link',
      'Ridge Lakes,"1,016",1.9,https://www.alltrails.com/trail/us/california/ridge-lakes',
      'Unknown Peak,not sure,,',
    ].join('\n')
    const p = parseCsv(csv, 'enrichment.csv', existing)
    const ridge = p.rows.find((r) => r.trail.name === 'Ridge Lakes')!
    expect(ridge.action).toBe('update')
    expect(ridge.trail.elevationGainFt).toBe(1016)
    expect(ridge.trail.estMinutes).toBe(114)
    expect(ridge.trail.sourceLink).toContain('alltrails.com')
    const unknown = p.rows.find((r) => r.trail.name === 'Unknown Peak')!
    expect(unknown.flags.some((f) => f.includes('elevation gain'))).toBe(true)
  })
})

describe('CSV fallback', () => {
  it('reads a CSV copy, including section rows, but without links', () => {
    const csv = [
      'CALIFORNIA,,,,,,,,,,',
      'Status,Trail,Location,Miles (est),Days (est),Permit Type,Permit Link,Planning Link,Notes,Trailhead,Drive Time',
      ',,,,,,,,,,',
      ',Lost Coast Trail,King Range,25.3mi,2-3,Lottery,BLM permits,,,Mattole,4hr',
    ].join('\n')
    const p = parseCsv(csv, 'fixture.csv', [])
    expect(p.rows.length).toBe(1)
    const row = p.rows[0]!
    expect(row.trail.name).toBe('Lost Coast Trail')
    expect(row.trail.stateRegion).toBe('California')
    expect(row.trail.estMiles).toBe(25.3)
    expect(row.trail.sourceLink).toBe('')
  })
})
