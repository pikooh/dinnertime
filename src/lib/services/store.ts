import type { CollectionName, Collections } from '../types'

/** Thrown to onError when the signed-in account may not see the data. */
export class AccessDeniedError extends Error {}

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
  /**
   * Creates or replaces one item. Resolves once the change is saved on this device, so the app keeps
   * working offline. If a server refuses the change later, onSyncError hears about it.
   */
  put<K extends CollectionName>(collection: K, item: Collections[K]): Promise<void>
  remove(collection: CollectionName, id: string): Promise<void>
  onSyncError(listener: (error: Error) => void): void
  /** Waits a moment for changes to reach the server. Returns false if some have not. */
  flush(): Promise<boolean>
  /** Deletes the copy on this device, including changes that never reached the server. Stop all subscriptions first. */
  clear(): Promise<void>
}
