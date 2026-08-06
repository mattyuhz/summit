/**
 * The app's storage, kept behind this one file so a cloud version can
 * replace it later without touching the screens.
 * Uses the browser's built-in database (IndexedDB) via Dexie.
 */
import Dexie, { type Table } from 'dexie'
import type { ImportLogEntry, Trail, Trip } from './types'

class SummitDb extends Dexie {
  trails!: Table<Trail, string>
  trips!: Table<Trip, string>
  importLogs!: Table<ImportLogEntry, string>
  settings!: Table<{ key: string; value: string }, string>

  constructor() {
    super('summit')
    this.version(1).stores({
      trails: 'id, name, stateRegion, status, priority',
      importLogs: 'id, when',
      settings: 'key',
    })
    this.version(2).stores({
      trails: 'id, name, stateRegion, status, priority',
      trips: 'id, status, plannedStart',
      importLogs: 'id, when',
      settings: 'key',
    })
  }
}

let _db: SummitDb | null = null
function db(): SummitDb {
  if (!_db) _db = new SummitDb()
  return _db
}

/**
 * The screens pass in Vue's reactive wrappers, which the browser database
 * can't store. Everything we keep is plain JSON data, so a JSON round-trip
 * safely unwraps them.
 */
function plain<T>(value: T): T {
  return JSON.parse(JSON.stringify(value))
}

export const trailStore = {
  async list(): Promise<Trail[]> {
    return db().trails.toArray()
  },
  async get(id: string): Promise<Trail | undefined> {
    return db().trails.get(id)
  },
  async put(trail: Trail): Promise<void> {
    await db().trails.put(plain({ ...trail, updatedAt: new Date().toISOString() }))
  },
  async bulkPut(trails: Trail[]): Promise<void> {
    await db().trails.bulkPut(plain(trails))
  },
  async remove(id: string): Promise<void> {
    await db().trails.delete(id)
  },
  async replaceAll(trails: Trail[]): Promise<void> {
    const rows = plain(trails)
    await db().transaction('rw', db().trails, async () => {
      await db().trails.clear()
      await db().trails.bulkPut(rows)
    })
  },
  async count(): Promise<number> {
    return db().trails.count()
  },
}

export const tripStore = {
  async list(): Promise<Trip[]> {
    return db().trips.toArray()
  },
  async get(id: string): Promise<Trip | undefined> {
    return db().trips.get(id)
  },
  async put(trip: Trip): Promise<void> {
    await db().trips.put(plain({ ...trip, updatedAt: new Date().toISOString() }))
  },
  async remove(id: string): Promise<void> {
    await db().trips.delete(id)
  },
  async replaceAll(trips: Trip[]): Promise<void> {
    const rows = plain(trips)
    await db().transaction('rw', db().trips, async () => {
      await db().trips.clear()
      await db().trips.bulkPut(rows)
    })
  },
}

export const importLogStore = {
  async list(): Promise<ImportLogEntry[]> {
    return db().importLogs.orderBy('when').reverse().toArray()
  },
  async add(entry: ImportLogEntry): Promise<void> {
    await db().importLogs.put(plain(entry))
  },
  async replaceAll(entries: ImportLogEntry[]): Promise<void> {
    const rows = plain(entries)
    await db().transaction('rw', db().importLogs, async () => {
      await db().importLogs.clear()
      await db().importLogs.bulkPut(rows)
    })
  },
}

export const settingsStore = {
  async get(key: string): Promise<string> {
    return (await db().settings.get(key))?.value ?? ''
  },
  async set(key: string, value: string): Promise<void> {
    await db().settings.put({ key, value })
  },
}

/** Ask the browser to keep this site's data through storage cleanups. */
export async function askToKeepData(): Promise<boolean> {
  try {
    if (navigator.storage?.persist) return await navigator.storage.persist()
  } catch { /* not available — fine */ }
  return false
}
