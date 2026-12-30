import type { CollectionName, Collections } from '../types'

/**
 * The only thing the app knows about its database.
 * To change provider, implement this interface and swap it in services/index.ts.
 */
export interface Store {
  /** Calls back with the full collection now and after every change. Returns an unsubscribe function. */
  subscribe<K extends CollectionName>(
    collection: K,
    onItems: (items: Collections[K][]) => void,
    onError: (error: Error) => void,
  ): () => void
  /** Creates or replaces one item. */
  put<K extends CollectionName>(collection: K, item: Collections[K]): Promise<void>
  remove(collection: CollectionName, id: string): Promise<void>
}
