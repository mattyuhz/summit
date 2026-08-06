/**
 * Turning spreadsheet text into tidy values.
 * Rule from the plan: normalize clear values, flag uncertain ones, never guess.
 */

export interface ParsedMiles {
  miles: number | null
  flag: string | null
}

export function parseMiles(text: string): ParsedMiles {
  const t = text.trim()
  if (!t) return { miles: null, flag: null }
  // "37", "60.5", "37mi", "37 mi", "37 miles"
  const m = t.match(/^~?\s*([\d,]+(?:\.\d+)?)\s*(?:mi|mile|miles)?\.?$/i)
  if (m && m[1]) {
    const n = Number(m[1].replace(/,/g, ''))
    if (Number.isFinite(n)) return { miles: n, flag: null }
  }
  return { miles: null, flag: `Couldn't read the miles value "${t}" — please check it.` }
}

export interface ParsedDays {
  min: number | null
  max: number | null
  flag: string | null
}

export function parseDays(text: string): ParsedDays {
  const t = text.trim().toLowerCase()
  if (!t) return { min: null, max: null, flag: null }

  const inWeeks = /weeks?/.test(t)
  const cleaned = t.replace(/weeks?|days?/g, '').trim()

  // "5-6", "5–6", "1 or 2", "1 to 2"
  const range = cleaned.match(/^(\d+)\s*(?:-|–|to|or)\s*(\d+)$/)
  if (range && range[1] && range[2]) {
    let min = Number(range[1])
    let max = Number(range[2])
    if (inWeeks) { min *= 7; max *= 7 }
    return { min, max, flag: null }
  }

  const single = cleaned.match(/^(\d+)$/)
  if (single && single[1]) {
    let n = Number(single[1])
    if (inWeeks) n *= 7
    return { min: n, max: n, flag: null }
  }

  return { min: null, max: null, flag: `Couldn't read the days value "${text.trim()}" — please check it.` }
}

export interface ParsedStatus {
  status: 'idea' | 'planned' | 'completed'
  flag: string | null
}

export function parseStatus(text: string): ParsedStatus {
  const t = text.trim()
  if (!t) return { status: 'idea', flag: null }
  const oneLine = t.replace(/\s+/g, ' ')
  if (/complet/i.test(oneLine)) {
    // e.g. "Completed 07/24-25/26" — the wording makes the date uncertain,
    // so the date part is kept as text and flagged instead of guessed.
    const rest = oneLine.replace(/complete[d]?/i, '').trim()
    if (rest) {
      return {
        status: 'completed',
        flag: `Marked completed with "${rest}" — the exact dates will be confirmed when trips are added.`,
      }
    }
    return { status: 'completed', flag: null }
  }
  if (/plan/i.test(oneLine)) return { status: 'planned', flag: null }
  return { status: 'idea', flag: `Status "${oneLine}" wasn't recognized — kept as an idea for now.` }
}

/** Collapse stray whitespace but keep intentional line breaks in notes. */
export function cleanText(text: string): string {
  return text.replace(/\r\n/g, '\n').replace(/[ \t]+/g, ' ').trim()
}

/** True for section rows like "CALIFORNIA" that label the rows beneath them. */
export function isSectionHeading(text: string): boolean {
  const t = text.trim()
  return t.length >= 2 && t.length <= 40 && t === t.toUpperCase() && /^[A-Z][A-Z .&-]*$/.test(t)
}

/** Title-case a section heading: "CALIFORNIA" -> "California". */
export function regionLabel(text: string): string {
  return text.trim().toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase())
}
