import { trailStore } from '~/utils/db'
import type { Trail } from '~/utils/types'

const trails = ref<Trail[]>([])
const loaded = ref(false)

export function useTrails() {
  async function refresh() {
    trails.value = await trailStore.list()
    loaded.value = true
  }
  if (import.meta.client && !loaded.value) refresh()

  async function save(trail: Trail) {
    await trailStore.put(trail)
    await refresh()
  }
  async function remove(id: string) {
    await trailStore.remove(id)
    await refresh()
  }
  return { trails, loaded, refresh, save, remove }
}
