import { createLocalStore } from './localStore'
import type { Store } from './store'

/** Provider choices live here and nowhere else. */
export const store: Store = createLocalStore()
