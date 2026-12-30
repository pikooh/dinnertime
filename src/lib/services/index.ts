import type { Auth } from './auth'
import type { Calendar } from './calendar'
import { createFirebaseApp } from './firebaseApp'
import { createFirebaseAuth, createGoogleTokens } from './firebaseAuth'
import { createFirestoreStore } from './firestoreStore'
import { CALENDAR_SCOPES, createGoogleCalendar } from './googleCalendar'
import { createLocalAuth } from './localAuth'
import { createLocalCalendar } from './localCalendar'
import { createLocalStore } from './localStore'
import type { Store } from './store'

/** Provider choices live here and nowhere else. `npm run dev:local` runs without any account. */
function createServices(): { auth: Auth; store: Store; calendar: Calendar } {
  if (import.meta.env.MODE === 'offline')
    return { auth: createLocalAuth(), store: createLocalStore(), calendar: createLocalCalendar() }
  const app = createFirebaseApp()
  return {
    auth: createFirebaseAuth(app),
    store: createFirestoreStore(app),
    calendar: createGoogleCalendar(createGoogleTokens(app, CALENDAR_SCOPES)),
  }
}

export const { auth, store, calendar } = createServices()
