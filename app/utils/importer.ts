/**
 * Reads a spreadsheet export (XLSX or CSV) into an import preview.
 *
 * Handles the real workbook's shape:
 *  - more than one trail sheet (a current tracker plus an older multi-state list);
 *  - section rows like CALIFORNIA that label the rows beneath them;
 *  - links stored as clickable text (including links on the trail-name cell,
 *    which is where the AllTrails link lives);
 *  - messy values like "37mi", "5-6", "2-3 weeks", and multi-line statuses.
 *
 * Nothing is saved here — this only builds a preview the user confirms.
 */
import ExcelJSDefault from 'exceljs'
import Papa from 'papaparse'
import { cleanText, isSectionHeading, parseDays, parseMiles, parseStatus, regionLabel } from './normalize'
import { newTrail, trailKey, type Trail } from './types'

const ExcelJS: any = (ExcelJSDefault as any)?.Workbook ? ExcelJSDefault : (ExcelJSDefault as any)?.default

/** Column headers we understand, lowercased. */
const KNOWN_HEADERS: Record<string, string> = {
  'status': 'status',
  'trail': 'trail',
  'location': 'location',
  'miles (est)': 'miles',
  'miles': 'miles',
  'days (est)': 'days',
  'days': 'days',
  'permit type': 'permitType',
  'permit link': 'permitLink',
  'planning link': 'planningLink',
  'notes': 'notes',
  'trailhead': 'trailhead',
  'drive time': 'driveTime',
  'date': 'date',
  // Enrichment columns (e.g. a file of AllTrails facts to fill blanks).
  'elevation gain (ft)': 'gain',
  'elevation gain': 'gain',
  'time (hours)': 'timeHours',
  'alltrails link': 'sourceLink',
}

export interface CellValue {
  text: string
  link: string
}

export interface PreviewRow {
  /** Stable key for the preview UI. */
  key: string
  sheet: string
  rowNumber: number
  /** 'new' | 'update' (matches a saved trail) | 'skip' */
  action: 'new' | 'update' | 'skip'
  /** Set when this row matches a trail already saved in the app. */
  matchesTrailId: string | null
  matchesTrailName: string | null
  trail: Trail
  flags: string[]
  raw: Record<string, string>
  /** Sheets/rows merged into this one (same trail in two sheets). */
  mergedFrom: string[]
}

export interface ImportPreview {
  fileName: string
  rows: PreviewRow[]
  skippedSheets: string[]
  notes: string[]
}

function cellOf(cell: any): CellValue {
  let v = cell?.value
  let text = ''
  let link = ''
  if (v == null) return { text, link }
  if (typeof v === 'object') {
    if (typeof v.hyperlink === 'string') {
      link = v.hyperlink
      v = v.text ?? ''
    }
    if (v && typeof v === 'object' && Array.isArray(v.richText)) {
      text = v.richText.map((r: any) => r?.text ?? '').join('')
      v = text
    }
    if (v && typeof v === 'object' && 'formula' in v) {
      // e.g. =HYPERLINK("https://…","Shown text")
      const f = String(v.formula ?? '')
      const m = f.match(/HYPERLINK\(\s*"([^"]+)"\s*(?:,\s*"([^"]*)")?/i)
      if (m && m[1]) {
        link = link || m[1]
        v = m[2] ?? v.result ?? ''
      } else {
        v = v.result ?? ''
      }
    }
    if (v && typeof v === 'object' && 'text' in v) v = (v as any).text
  }
  if (v instanceof Date) text = v.toISOString().slice(0, 10)
  else text = String(v ?? '')
  if (!link && typeof cell?.hyperlink === 'string') link = cell.hyperlink
  // Excel stores some links as mailto or internal refs; keep web links only.
  if (link && !/^https?:\/\//i.test(link)) link = ''
  return { text: text.trim(), link }
}

interface SheetTable {
  name: string
  columns: Record<string, number> // canonical key -> column number
  rows: Array<{ rowNumber: number; cells: Record<string, CellValue>; region: string }>
}

function readSheet(ws: any): SheetTable | null {
  // Find a header row in the first few rows: it must contain "Trail"
  // plus at least one other known column.
  let headerRow = 0
  let columns: Record<string, number> = {}
  const maxScan = Math.min(ws.rowCount, 6)
  for (let r = 1; r <= maxScan; r++) {
    const row = ws.getRow(r)
    const found: Record<string, number> = {}
    row.eachCell({ includeEmpty: false }, (cell: any, col: number) => {
      const t = cellOf(cell).text.toLowerCase()
      const key = KNOWN_HEADERS[t]
      if (key && !(key in found)) found[key] = col
    })
    if (found.trail && Object.keys(found).length >= 3) {
      headerRow = r
      columns = found
      break
    }
  }
  if (!headerRow) return null

  const rows: SheetTable['rows'] = []
  let region = ''

  // Section headings can appear above the header row (a banner) as well as below.
  for (let r = 1; r < headerRow; r++) {
    const first = cellOf(ws.getRow(r).getCell(1)).text
    if (first && isSectionHeading(first)) region = regionLabel(first)
  }

  for (let r = headerRow + 1; r <= ws.rowCount; r++) {
    const row = ws.getRow(r)
    const cells: Record<string, CellValue> = {}
    let nonEmpty = 0
    let firstText = ''
    row.eachCell({ includeEmpty: false }, (cell: any, col: number) => {
      const v = cellOf(cell)
      if (v.text || v.link) nonEmpty++
      if (!firstText && v.text) firstText = v.text
    })
    if (nonEmpty === 0) continue
    // A row with a single ALL-CAPS value is a section heading like COLORADO.
    if (nonEmpty <= 2 && isSectionHeading(firstText)) {
      const isRealSection = !Object.values(columns).some((col) => {
        const t = cellOf(row.getCell(col)).text
        return t && t !== firstText && !isSectionHeading(t)
      })
      if (isRealSection) {
        region = regionLabel(firstText)
        continue
      }
    }
    for (const [key, col] of Object.entries(columns)) {
      cells[key] = cellOf(row.getCell(col))
    }
    if (!cells.trail?.text) continue // no trail name — nothing to import
    rows.push({ rowNumber: r, cells, region })
  }
  return { name: ws.name, columns, rows }
}

function rowToTrail(
  sheet: SheetTable,
  row: SheetTable['rows'][number],
  fileName: string,
  importedAt: string,
): { trail: Trail; flags: string[]; raw: Record<string, string> } {
  const c = row.cells
  const flags: string[] = []
  const raw: Record<string, string> = {}
  for (const [key, v] of Object.entries(c)) {
    if (v.text) raw[key] = v.text
    if (v.link) raw[key + 'Link'] = v.link
  }
  if (row.region) raw.section = row.region

  const miles = parseMiles(c.miles?.text ?? '')
  if (miles.flag) flags.push(miles.flag)
  const days = parseDays(c.days?.text ?? '')
  if (days.flag) flags.push(days.flag)
  const status = parseStatus(c.status?.text ?? '')
  if (status.flag) flags.push(status.flag)

  let gainFt: number | null = null
  if (c.gain?.text) {
    const n = Number(c.gain.text.replace(/[,\s]|ft\.?$/gi, ''))
    if (Number.isFinite(n)) gainFt = n
    else flags.push(`Couldn't read the elevation gain "${c.gain.text}" — please check it.`)
  }
  let estMinutes: number | null = null
  if (c.timeHours?.text) {
    const n = Number(c.timeHours.text)
    if (Number.isFinite(n)) estMinutes = Math.round(n * 60)
    else flags.push(`Couldn't read the time "${c.timeHours.text}" — please check it.`)
  }

  const trail = newTrail({
    name: cleanText(c.trail?.text ?? ''),
    stateRegion: row.region,
    location: cleanText(c.location?.text ?? ''),
    estMiles: miles.miles,
    estMilesText: c.miles?.text ?? '',
    estDaysMin: days.min,
    estDaysMax: days.max,
    estDaysText: c.days?.text ?? '',
    permitType: cleanText(c.permitType?.text ?? ''),
    permitLink: c.permitLink?.link ?? '',
    permitLinkText: cleanText(c.permitLink?.text ?? ''),
    planningLink: c.planningLink?.link ?? '',
    planningLinkText: cleanText(c.planningLink?.text ?? ''),
    sourceLink: c.trail?.link || c.sourceLink?.link || cleanText(c.sourceLink?.text ?? ''),
    elevationGainFt: gainFt,
    estMinutes,
    trailhead: cleanText(c.trailhead?.text ?? ''),
    driveTime: cleanText(c.driveTime?.text ?? ''),
    notes: (c.notes?.text ?? '').trim(),
    status: status.status,
    importedStatus: c.status?.text ?? '',
    flags: [],
    sources: [{ file: fileName, sheet: sheet.name, row: row.rowNumber, importedAt, raw }],
  })
  return { trail, flags, raw }
}

/** Merge b into a, filling only a's blanks. Used when the same trail is in two sheets. */
function fillBlanks(a: Trail, b: Trail): Trail {
  const out = { ...a }
  const fields: Array<keyof Trail> = [
    'stateRegion', 'location', 'estMilesText', 'estDaysText', 'permitType',
    'permitLink', 'permitLinkText', 'planningLink', 'planningLinkText',
    'sourceLink', 'trailhead', 'driveTime', 'notes', 'importedStatus',
  ]
  for (const f of fields) {
    if (!out[f] && b[f]) (out as any)[f] = b[f]
  }
  if (out.estMiles == null && b.estMiles != null) {
    out.estMiles = b.estMiles
  }
  if (out.estDaysMin == null && b.estDaysMin != null) {
    out.estDaysMin = b.estDaysMin
    out.estDaysMax = b.estDaysMax
  }
  out.sources = [...a.sources, ...b.sources]
  return out
}

export async function parseXlsx(
  buffer: ArrayBuffer,
  fileName: string,
  existing: Trail[],
): Promise<ImportPreview> {
  const wb = new ExcelJS.Workbook()
  await wb.xlsx.load(buffer)
  const importedAt = new Date().toISOString()

  const tables: SheetTable[] = []
  const skippedSheets: string[] = []
  wb.eachSheet((ws: any) => {
    const table = readSheet(ws)
    if (table && table.rows.length) tables.push(table)
    else skippedSheets.push(ws.name)
  })

  // Prefer the sheet that has a Status column (the current tracker) as the
  // base when the same trail appears in more than one sheet.
  tables.sort((a, b) => Number('status' in b.columns) - Number('status' in a.columns))

  const byKey = new Map<string, PreviewRow>()
  const notes: string[] = []
  for (const table of tables) {
    for (const row of table.rows) {
      const { trail, flags, raw } = rowToTrail(table, row, fileName, importedAt)
      const key = trailKey(trail.name)
      const existingRow = byKey.get(key)
      if (existingRow) {
        existingRow.trail = fillBlanks(existingRow.trail, trail)
        existingRow.flags = [...new Set([...existingRow.flags, ...flags])]
        existingRow.mergedFrom.push(`${table.name} row ${row.rowNumber}`)
      } else {
        byKey.set(key, {
          key: `${table.name}:${row.rowNumber}`,
          sheet: table.name,
          rowNumber: row.rowNumber,
          action: 'new',
          matchesTrailId: null,
          matchesTrailName: null,
          trail,
          flags,
          raw,
          mergedFrom: [],
        })
      }
    }
  }

  const rows = [...byKey.values()]
  matchAgainstExisting(rows, existing)

  const mergedCount = rows.filter((r) => r.mergedFrom.length).length
  if (mergedCount) {
    notes.push(`${mergedCount} trail${mergedCount === 1 ? ' was' : 's were'} listed on more than one sheet — the copies were combined into one row each.`)
  }
  return { fileName, rows, skippedSheets, notes }
}

export function parseCsv(text: string, fileName: string, existing: Trail[]): ImportPreview {
  const parsed = Papa.parse<string[]>(text, { skipEmptyLines: 'greedy' })
  const data = (parsed.data || []).map((r) => r.map((c) => String(c ?? '')))
  const importedAt = new Date().toISOString()

  // Find the header row the same way as for XLSX.
  let headerIdx = -1
  let columns: Record<string, number> = {}
  for (let i = 0; i < Math.min(data.length, 6); i++) {
    const found: Record<string, number> = {}
    const rowArr = data[i] ?? []
    rowArr.forEach((cellText, col) => {
      const key = KNOWN_HEADERS[cellText.trim().toLowerCase()]
      if (key && !(key in found)) found[key] = col
    })
    if (found.trail !== undefined && Object.keys(found).length >= 3) {
      headerIdx = i
      columns = found
      break
    }
  }
  if (headerIdx === -1) {
    return {
      fileName,
      rows: [],
      skippedSheets: [],
      notes: ['Couldn\'t find the header row (the one with "Trail", "Location", and so on). Is this the right file?'],
    }
  }

  let region = ''
  for (let i = 0; i < headerIdx; i++) {
    const first = (data[i] ?? []).find((t) => t.trim())?.trim() ?? ''
    if (first && isSectionHeading(first)) region = regionLabel(first)
  }

  const table: SheetTable = { name: 'CSV', columns: {}, rows: [] }
  const rows: PreviewRow[] = []
  const byKey = new Map<string, PreviewRow>()
  for (let i = headerIdx + 1; i < data.length; i++) {
    const arr = data[i] ?? []
    const nonEmpty = arr.filter((t) => t.trim()).length
    if (!nonEmpty) continue
    const firstText = arr.find((t) => t.trim())?.trim() ?? ''
    if (nonEmpty <= 2 && isSectionHeading(firstText)) {
      region = regionLabel(firstText)
      continue
    }
    const cells: Record<string, CellValue> = {}
    for (const [key, col] of Object.entries(columns)) {
      cells[key] = { text: (arr[col] ?? '').trim(), link: '' }
    }
    if (!cells.trail?.text) continue
    const { trail, flags, raw } = rowToTrail(table, { rowNumber: i + 1, cells, region }, fileName, importedAt)
    const key = trailKey(trail.name)
    if (!byKey.has(key)) {
      const row: PreviewRow = {
        key: `csv:${i + 1}`,
        sheet: 'CSV',
        rowNumber: i + 1,
        action: 'new',
        matchesTrailId: null,
        matchesTrailName: null,
        trail,
        flags,
        raw,
        mergedFrom: [],
      }
      byKey.set(key, row)
      rows.push(row)
    }
  }
  matchAgainstExisting(rows, existing)
  const notes: string[] = ['CSV files can\'t carry the links hidden behind text — if your sheet has clickable names, the XLSX file keeps those links.']
  return { fileName, rows, skippedSheets: [], notes }
}

function matchAgainstExisting(rows: PreviewRow[], existing: Trail[]) {
  const byKey = new Map(existing.map((t) => [trailKey(t.name), t]))
  for (const row of rows) {
    const match = byKey.get(trailKey(row.trail.name))
    if (match) {
      row.matchesTrailId = match.id
      row.matchesTrailName = match.name
      row.action = 'update'
    }
  }
}
