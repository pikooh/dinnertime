import { app, save } from './app.svelte'
import { today } from './logic/dates'
import { COLLECTIONS, type CollectionName, type Collections } from './types'

export function exportAll() {
  const data = Object.fromEntries(COLLECTIONS.map((name) => [name, app[name]]))
  const blob = new Blob([JSON.stringify({ app: 'dinnertime', version: 1, data }, null, 2)], { type: 'application/json' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = `dinnertime-export-${today()}.json`
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}

const isText = (value: unknown) => typeof value === 'string'
const isTextList = (value: unknown) => Array.isArray(value) && value.every(isText)
/** What the database accepts as an id */
const isId = (value: unknown) => typeof value === 'string' && /^(?!\.{1,2}$)(?!__.*__$)[^/]+$/.test(value)
const VALID: { [K in CollectionName]: (item: any) => boolean } = {
  recipes: (r) => isText(r.title) && r.servings > 0 && isTextList(r.ingredients) && isTextList(r.steps) && isText(r.notes) && isText(r.sourceUrl),
  meals: (m) => /^\d{4}-\d\d-\d\d$/.test(m.date) && isText(m.title) && m.servings > 0 && (m.recipeId === null || isText(m.recipeId)),
  checks: (c) => isText(c.week) && isText(c.key) && ['bought', 'have'].includes(c.state) && !!c.amounts && typeof c.amounts === 'object',
  extras: (e) => isText(e.week) && isText(e.text) && typeof e.done === 'boolean',
  prefs: (p) => isText(p.key) && typeof p.staple === 'boolean' && (p.pack === null || (isText(p.pack?.dim) && p.pack.amount > 0)),
}

/** Adds the file's items to what is here; items with the same id are replaced. Checks everything before saving anything. */
export async function importAll(text: string): Promise<string> {
  let file: any
  try {
    file = JSON.parse(text)
  } catch {
    return 'That file is not valid JSON. Nothing was changed.'
  }
  if (file?.app !== 'dinnertime' || file.version !== 1 || !file.data) return 'That is not a Dinnertime export. Nothing was changed.'
  for (const name of COLLECTIONS) {
    const items = file.data[name] ?? []
    if (!Array.isArray(items) || !items.every((item) => item && isId(item.id) && VALID[name](item)))
      return `Some ${name} in that file are damaged. Nothing was changed.`
  }
  let count = 0
  for (const name of COLLECTIONS)
    for (const item of file.data[name] ?? []) {
      if (!(await save(name, item as Collections[typeof name]))) return `Saving stopped after ${count} items.`
      count++
    }
  return `Imported ${count} items.`
}
