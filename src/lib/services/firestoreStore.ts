import type { FirebaseApp } from 'firebase/app'
import {
  collection, deleteDoc, doc, initializeFirestore, onSnapshot, persistentLocalCache, persistentMultipleTabManager, setDoc,
} from 'firebase/firestore'
import { AccessDeniedError, type Store } from './store'

const translate = (error: Error & { code?: string }) =>
  error.code === 'permission-denied' ? new AccessDeniedError('This account has no access.') : error

/** Shared between devices, live, with an offline copy on each one. */
export function createFirestoreStore(app: FirebaseApp): Store {
  const db = initializeFirestore(app, {
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
  })
  const listeners = new Set<(error: Error) => void>()
  // Firestore's promises wait for the server, which never answers offline. The local copy is already updated.
  const inBackground = (write: Promise<void>) => {
    write.catch((error) => listeners.forEach((listener) => listener(translate(error))))
  }

  return {
    subscribe: (name, onItems, onError) =>
      onSnapshot(
        collection(db, name),
        (snapshot) => onItems(snapshot.docs.map((item) => ({ ...item.data(), id: item.id }) as any)),
        (error) => onError(translate(error)),
      ),
    async put(name, item) {
      inBackground(setDoc(doc(db, name, item.id), item))
    },
    async remove(name, id) {
      inBackground(deleteDoc(doc(db, name, id)))
    },
    onSyncError: (listener) => void listeners.add(listener),
  }
}
