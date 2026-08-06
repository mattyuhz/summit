import { tripStore } from '~/utils/db'
import type { Trip } from '~/utils/types'

const trips = ref<Trip[]>([])
const loaded = ref(false)

export function useTrips() {
  async function refresh() {
    trips.value = await tripStore.list()
    loaded.value = true
  }
  if (import.meta.client && !loaded.value) refresh()

  async function save(trip: Trip) {
    await tripStore.put(trip)
    await refresh()
  }
  async function remove(id: string) {
    await tripStore.remove(id)
    await refresh()
  }
  return { trips, loaded, refresh, save, remove }
}
