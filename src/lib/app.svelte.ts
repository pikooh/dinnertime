import { store } from './services'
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
  /** Monday of the week shown in the Week and Shopping views */
  week = $state(weekStart(today()))
}

export const app = new AppState()

const fail = (error: unknown) => {
  app.error = error instanceof Error ? error.message : String(error)
}

export function connect(): () => void {
  const stops = COLLECTIONS.map((name) =>
    store.subscribe(name, (items) => ((app as Record<CollectionName, unknown>)[name] = items), fail),
  )
  return () => stops.forEach((stop) => stop())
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
export const recipeOf = (meal: Meal) => app.recipes.find((recipe) => recipe.id === meal.recipeId)

const mealsIn = (monday: string) => app.meals.filter((meal) => weekStart(meal.date) === monday)
export const linesFor = (monday: string): Line[] => buildShopping(mealsIn(monday), app.recipes, app.prefs)
/** Planned meals whose recipe has been deleted, so their ingredients are unknown. */
export const orphansIn = (monday: string) => mealsIn(monday).filter((meal) => meal.recipeId && !recipeOf(meal))

/** Safe as a document id in any database: no slashes. */
const checkId = (week: string, key: string) => `${week}_${encodeURIComponent(key)}`
export const checkFor = (week: string, key: string) => app.checks.find((check) => check.id === checkId(week, key))
export const makeCheck = (week: string, key: string, state: Check['state'], amounts: Check['amounts']): Check => ({
  id: checkId(week, key), week, key, state, amounts,
})
export const prefFor = (key: string): Pref =>
  app.prefs.find((pref) => pref.key === key) ?? { id: encodeURIComponent(key), key, staple: false, pack: null }
