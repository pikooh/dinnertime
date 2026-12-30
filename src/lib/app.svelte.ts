import { auth, store } from './services'
import type { User } from './services/auth'
import { AccessDeniedError } from './services/store'
import { today, weekStart } from './logic/dates'
import { buildShopping, type Line } from './logic/shopping'
import {
  COLLECTIONS, type Check, type CollectionName, type Collections, type Extra, type Meal, type Pref, type Recipe,
} from './types'

/** Live copies of everything in the store, shared by all views. */
class AppState {
  recipes = $state.raw<Recipe[]>([])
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

export const watchUser = () => auth.subscribe((user) => (app.user = user))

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
export const signOut = () => auth.signOut().catch(fail)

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
