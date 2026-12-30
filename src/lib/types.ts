export interface Recipe {
  id: string
  title: string
  servings: number
  sourceUrl: string
  /** One raw line per ingredient. Parsed when needed, so nothing typed is ever lost. */
  ingredients: string[]
  steps: string[]
  /** Our own changes: "less salt", "10 min longer". */
  notes: string
}

export interface Meal {
  id: string
  /** Local date, YYYY-MM-DD */
  date: string
  /** null for free-text entries such as "Eating out" */
  recipeId: string | null
  title: string
  servings: number
}

/** A ticked line on one week's shopping list. */
export interface Check {
  id: string
  week: string
  key: string
  state: 'bought' | 'have'
  /** Amount per dimension when ticked. If the plan later needs more, the tick no longer counts. */
  amounts: Record<string, number>
}

/** Something on the list that is not from a recipe. */
export interface Extra {
  id: string
  week: string
  text: string
  done: boolean
}

/** What we know about an ingredient across all weeks. */
export interface Pref {
  id: string
  key: string
  staple: boolean
  pack: { dim: string; amount: number } | null
}

export interface Collections {
  recipes: Recipe
  meals: Meal
  checks: Check
  extras: Extra
  prefs: Pref
}

export type CollectionName = keyof Collections
export const COLLECTIONS: CollectionName[] = ['recipes', 'meals', 'checks', 'extras', 'prefs']
