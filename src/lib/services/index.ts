import type { Auth } from './auth'
import { createFirebaseApp } from './firebaseApp'
import { createFirebaseAuth } from './firebaseAuth'
import { createFirestoreStore } from './firestoreStore'
import { createLocalAuth } from './localAuth'
import { createLocalStore } from './localStore'
import type { Store } from './store'

/** Provider choices live here and nowhere else. `npm run dev:local` runs without any account. */
function createServices(): { auth: Auth; store: Store } {
  if (import.meta.env.MODE === 'offline') return { auth: createLocalAuth(), store: createLocalStore() }
  const app = createFirebaseApp()
  return { auth: createFirebaseAuth(app), store: createFirestoreStore(app) }
}

export const { auth, store } = createServices()
