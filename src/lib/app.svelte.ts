import { tick } from 'svelte'
import { auth, calendar, store } from './services'
import type { User } from './services/auth'
import { AccessDeniedError } from './services/store'
import { today, weekStart } from './logic/dates'
import { buildShopping, type Line } from './logic/shopping'
import { recipeSlugs } from './logic/slugs'
import {
  COLLECTIONS, type Check, type CollectionName, type Collections, type Extra, type Meal, type Pref, type Recipe,
} from './types'

/** Live copies of everything in the store, shared by all views. */
class AppState {
  recipes = $state.raw<Recipe[]>([])
  /** Recipe id → its name as used in links */
  slugs = $derived(recipeSlugs(this.recipes))
  meals = $state.raw<Meal[]>([])
  checks = $state.raw<Check[]>([])
  extras = $state.raw<Extra[]>([])
  prefs = $state.raw<Pref[]>([])
  error = $state('')
  /** undefined while we don't know yet, null when signed out */
  user = $state.raw<User | null | undefined>(undefined)
  denied = $state(false)
  /** Collections that have arrived since signing in */
  arrived = $state.raw(new Set<CollectionName>())
  /** Monday of the week shown in the Week and Shopping views */
  week = $state(weekStart(today()))
}

export const app = new AppState()

const fail = (error: unknown) => {
  if (error instanceof AccessDeniedError) {
    app.denied = true
    return
  }
  app.error = error instanceof Error ? error.message : String(error)
}

store.onSyncError(fail)

/** Where this device remembers the chosen calendar */
export const CALENDAR_KEY = 'dinnertime-calendar'

/** Leaves nothing of one person's behind for the next. */
async function switchUser(user: User | null) {
  const before = app.user
  if (!user || (before && before.id !== user.id)) {
    // Shows "Loading" and ends the subscriptions, which must happen before clearing.
    app.user = undefined
    calendar.disconnect()
    localStorage.removeItem(CALENDAR_KEY)
    await tick()
    await store.clear().catch(fail)
  }
  app.user = user
}

let switching = Promise.resolve()
/** One change at a time, so nobody gets in while the last person's data is being cleared. */
export const watchUser = () => auth.subscribe((user) => (switching = switching.then(() => switchUser(user)).catch(fail)))

/** Loads everything for the signed-in user. The returned function forgets it all again. */
export function connect(): () => void {
  app.denied = false
  const stops = COLLECTIONS.map((name) =>
    store.subscribe(
      name,
      (items) => {
        ;(app as Record<CollectionName, unknown>)[name] = items
        app.arrived = new Set(app.arrived).add(name)
      },
      fail,
    ),
  )
  return () => {
    stops.forEach((stop) => stop())
    for (const name of COLLECTIONS) app[name] = []
    app.arrived = new Set()
  }
}

export const isLoaded = () => app.arrived.size === COLLECTIONS.length
export const signIn = () => auth.signIn().catch(fail)

const UNSAVED = 'Some changes have not been saved online yet. Go online first, or press “Sign out” again to lose them.'
/** Signing out deletes the copy on this device, so warn once if that would lose changes. */
export async function signOut(): Promise<void> {
  try {
    if (app.error !== UNSAVED && !(await store.flush())) {
      app.error = UNSAVED
      return
    }
    app.error = ''
    await auth.signOut()
  } catch (error) {
    fail(error)
  }
}

/** Saves one item. Returns false, and shows the error, if it could not be saved. */
export async function save<K extends CollectionName>(collection: K, item: Collections[K]): Promise<boolean> {
  try {
    await store.put(collection, item)
    return true
  } catch (error) {
    fail(error)
    return false
  }
}

export async function remove(collection: CollectionName, id: string): Promise<void> {
  try {
    await store.remove(collection, id)
  } catch (error) {
    fail(error)
  }
}

export const newId = () => crypto.randomUUID()
/** Finds a recipe by what stands in a link: its id or its name. */
export const recipeAt = (link: string) =>
  app.recipes.find((recipe) => recipe.id === link) ?? app.recipes.find((recipe) => app.slugs.get(recipe.id) === link)
export const recipeOf = (meal: Meal) => app.recipes.find((recipe) => recipe.id === meal.recipeId)

const mealsIn = (monday: string) => app.meals.filter((meal) => weekStart(meal.date) === monday)
export const linesFor = (monday: string): Line[] => buildShopping(mealsIn(monday), app.recipes, app.prefs)
/** Planned meals that add nothing to the shopping list, because the recipe is deleted or has no ingredients. */
export const incompleteIn = (monday: string) =>
  mealsIn(monday).filter((meal) => meal.recipeId && !recipeOf(meal)?.ingredients.length)

/** Safe as a document id in any database: no slashes. */
const checkId = (week: string, key: string) => `${week}_${encodeURIComponent(key)}`
export const checkFor = (week: string, key: string) => app.checks.find((check) => check.id === checkId(week, key))
export const makeCheck = (week: string, key: string, state: Check['state'], amounts: Check['amounts']): Check => ({
  id: checkId(week, key), week, key, state, amounts,
})
export const prefFor = (key: string): Pref =>
  app.prefs.find((pref) => pref.key === key) ?? { id: encodeURIComponent(key), key, staple: false, pack: null }
