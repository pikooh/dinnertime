import type { CollectionName } from '../types'
import type { Store } from './store'

const PREFIX = 'dinnertime:'

/** Keeps everything in this browser. No account, no sync between devices. */
export function createLocalStore(storage: Storage = localStorage): Store {
  const listeners = new Map<CollectionName, Set<() => void>>()

  function read(collection: CollectionName): any[] {
    const raw = storage.getItem(PREFIX + collection)
    return raw ? JSON.parse(raw) : []
  }

  function write(collection: CollectionName, items: any[]) {
    storage.setItem(PREFIX + collection, JSON.stringify(items))
    listeners.get(collection)?.forEach((notify) => notify())
  }

  // Changes made in another tab
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', (event) => {
      if (!event.key?.startsWith(PREFIX)) return
      const collection = event.key.slice(PREFIX.length) as CollectionName
      listeners.get(collection)?.forEach((notify) => notify())
    })
  }

  return {
    subscribe(collection, onItems, onError) {
      const notify = () => {
        try {
          onItems(read(collection))
        } catch (error) {
          onError(error as Error)
        }
      }
      const set = listeners.get(collection) ?? new Set()
      listeners.set(collection, set.add(notify))
      notify()
      return () => set.delete(notify)
    },
    async put(collection, item) {
      const items = read(collection)
      const index = items.findIndex((other) => other.id === item.id)
      if (index < 0) items.push(item)
      else items[index] = item
      write(collection, items)
    },
    async remove(collection, id) {
      write(collection, read(collection).filter((item) => item.id !== id))
    },
    onSyncError() {},
    // There are no accounts here, and this is the only copy.
    flush: async () => true,
    async clear() {},
  }
}
