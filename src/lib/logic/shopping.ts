import type { Check, Meal, Pref, Recipe } from '../types'
import { defaultPack, formatAmount, ingredientKey, parseIngredient } from './ingredients'
import { shortDay } from './dates'

const EPS = 0.001

export interface Use {
  mealId: string
  date: string
  title: string
  amount: number
}

/** One unit's worth of an ingredient. Amounts in different units are never mixed. */
export interface Part {
  dim: string
  need: number
  buy: number
  pack: number | null
  uses: Use[]
}

export interface Line {
  key: string
  name: string
  parts: Part[]
  /** At least one recipe wants this without saying how much. */
  unmeasured: boolean
  sources: { date: string; title: string; text: string }[]
  staple: boolean
}

export const byDate = (a: Meal, b: Meal) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id)

export function buildShopping(meals: Meal[], recipes: Recipe[], prefs: Pref[]): Line[] {
  const recipeById = new Map(recipes.map((recipe) => [recipe.id, recipe]))
  const prefByKey = new Map(prefs.map((pref) => [pref.key, pref]))
  const lines = new Map<string, Line>()

  for (const meal of [...meals].sort(byDate)) {
    const recipe = meal.recipeId ? recipeById.get(meal.recipeId) : undefined
    if (!recipe) continue
    const factor = meal.servings / (recipe.servings || 1)

    for (const raw of recipe.ingredients) {
      const item = parseIngredient(raw)
      if (item.heading || !item.name) continue
      const key = ingredientKey(item.name)
      let line = lines.get(key)
      if (!line) {
        line = { key, name: item.name, parts: [], unmeasured: false, sources: [], staple: prefByKey.get(key)?.staple ?? false }
        lines.set(key, line)
      }
      if (item.amount === null) {
        line.unmeasured = true
        line.sources.push({ date: meal.date, title: recipe.title, text: raw.trim() })
        continue
      }
      const amount = item.amount * factor
      line.sources.push({ date: meal.date, title: recipe.title, text: formatAmount(item.dim, amount) })
      let part = line.parts.find((other) => other.dim === item.dim)
      if (!part) line.parts.push((part = { dim: item.dim, need: 0, buy: 0, pack: null, uses: [] }))
      part.need += amount
      const use = part.uses.find((other) => other.mealId === meal.id)
      if (use) use.amount += amount
      else part.uses.push({ mealId: meal.id, date: meal.date, title: recipe.title, amount })
    }
  }

  for (const line of lines.values()) {
    const pack = prefByKey.get(line.key)?.pack
    for (const part of line.parts) {
      part.pack = pack?.dim === part.dim ? pack.amount : defaultPack(part.dim)
      part.buy = part.pack ? Math.ceil(part.need / part.pack - EPS) * part.pack : part.need
    }
  }
  return [...lines.values()].sort((a, b) => a.name.localeCompare(b.name, 'de'))
}

export function describeBuy(line: Line): string {
  const parts = line.parts.map((part) =>
    part.pack && part.pack !== 1
      ? `${Math.round(part.buy / part.pack)} × ${formatAmount(part.dim, part.pack)}`
      : formatAmount(part.dim, part.buy),
  )
  if (line.unmeasured) parts.push(parts.length ? 'a little extra' : 'some')
  return parts.join(' + ')
}

export function describeSpare(line: Line): string {
  return line.parts
    .filter((part) => part.buy - part.need > EPS)
    .map((part) => `need ${formatAmount(part.dim, part.need)}, ${formatAmount(part.dim, part.buy - part.need)} spare`)
    .join('; ')
}

export const amountsOf = (line: Line): Record<string, number> =>
  Object.fromEntries(line.parts.map((part) => [part.dim, part.need]))

/** A tick counts only while it still covers what the plan needs. */
export function isCovered(line: Line, check: Check | undefined): boolean {
  return !!check && line.parts.every((part) => (check.amounts[part.dim] ?? 0) >= part.need - EPS)
}

/**
 * What to tell the cook about each ingredient of one meal: how much of it to keep, and for when.
 * Returns ingredient key → note. `atHome` lists things already in the kitchen, where we don't know the total.
 */
export function leftoverNotes(mealId: string, lines: Line[], atHome: Set<string> = new Set()): Map<string, string> {
  const notes = new Map<string, string>()
  for (const line of lines) {
    if (line.staple) continue
    const texts: string[] = []
    for (const part of line.parts) {
      const index = part.uses.findIndex((use) => use.mealId === mealId)
      if (index < 0) continue
      const show = (amount: number) => formatAmount(part.dim, amount)
      const later = part.uses.slice(index + 1)
      const spare = atHome.has(line.key) ? 0 : part.buy - part.need
      if (later.length) {
        const plans = later.map((use) => `${show(use.amount)} for ${shortDay(use.date)} (${use.title})`)
        texts.push(`Use ${show(part.uses[index].amount)}, keep ${plans.join(' and ')}`)
        if (spare > EPS) texts.push(`${show(spare)} more is spare`)
      } else if (spare > EPS) {
        texts.push(`Use ${show(part.uses[index].amount)}, ${show(spare)} left over with no plan`)
      } else if (index > 0) {
        texts.push('Use up the rest')
      }
    }
    if (texts.length) notes.set(line.key, texts.join('. '))
  }
  return notes
}
