import { app, remove, save } from './app.svelte'
import { addDays, today, weekStart } from './logic/dates'
import { COLLECTIONS, type Pref, type Recipe } from './types'

const recipe = (id: string, title: string, ingredients: string[], steps: string[], notes = ''): Recipe => ({
  id: `sample-${id}`, title, servings: 2, sourceUrl: '', ingredients, steps, notes,
})

const RECIPES: Recipe[] = [
  recipe('tzatziki', 'Ofenkartoffeln mit Tzatziki',
    ['600 g Kartoffeln', '2 EL Olivenöl', '½ Gurke', '180 g griechisches Joghurt', '1 Knoblauchzehe', '½ Bund Dill', 'Salz'],
    ['Ofen auf 200 °C vorheizen. Kartoffeln in Spalten schneiden, mit Öl und Salz mischen.', '35 Minuten backen, einmal wenden.', 'Gurke raffeln, salzen und ausdrücken. Mit Joghurt, Knoblauch und Dill mischen.'],
    'Kartoffeln lieber 45 Minuten backen.'),
  recipe('salat', 'Griechischer Salat',
    ['1 Gurke', '4 Tomaten', '1 rote Zwiebel', '150 g Feta', '80 g Oliven', '3 EL Olivenöl', '1 TL Oregano', 'Salz'],
    ['Gurke, Tomaten und Zwiebel schneiden.', 'Mit Öl, Oregano und Salz mischen.', 'Feta und Oliven darübergeben.']),
  recipe('pasta', 'Pasta mit Tomaten und Feta',
    ['250 g Penne', '3 Tomaten', '100 g Feta', '1 Knoblauchzehe', '2 EL Olivenöl', '½ Bund Basilikum', 'Salz'],
    ['Penne in Salzwasser al dente kochen.', 'Knoblauch im Öl andünsten, gewürfelte Tomaten zugeben und 8 Minuten köcheln.', 'Mit den Penne mischen, Feta und Basilikum darübergeben.']),
  recipe('linsen', 'Rotes Linsencurry',
    ['200 g rote Linsen', '1 Dose Kokosmilch', '1 Zwiebel', '2 Karotten', '1 Knoblauchzehe', '1 EL Currypaste', '150 g Reis', 'Salz'],
    ['Zwiebel und Knoblauch andünsten, Currypaste kurz mitrösten.', 'Karotten, Linsen, Kokosmilch und 2 dl Wasser zugeben.', '20 Minuten köcheln. Reis nach Packung kochen.']),
]

const pref = (key: string, staple: boolean, pack: Pref['pack']): Pref => ({ id: `sample-${encodeURIComponent(key)}`, key, staple, pack })
const PREFS = [pref('feta', false, { dim: 'g', amount: 200 }), pref('salz', true, null), pref('olivenöl', true, null)]

/** Plans Monday, Wednesday, Thursday and Saturday of the current week. */
export async function loadSamples() {
  for (const item of RECIPES) await save('recipes', item)
  const monday = weekStart(today())
  app.week = monday
  for (const [index, offset] of [0, 2, 3, 5].entries()) {
    const { id, title } = RECIPES[index]
    await save('meals', { id: `sample-meal-${index}`, date: addDays(monday, offset), recipeId: id, title, servings: 2 })
  }
  // Never replace a setting someone has already made.
  for (const item of PREFS) if (!app.prefs.some((other) => other.key === item.key)) await save('prefs', item)
}

export const hasSamples = () => app.recipes.some((item) => item.id.startsWith('sample-'))

/** A sample setting that someone has changed since is theirs now. */
const isChanged = (item: Pref) => {
  const sample = PREFS.find((other) => other.id === item.id)
  return !sample || sample.staple !== item.staple || sample.pack?.dim !== item.pack?.dim || sample.pack?.amount !== item.pack?.amount
}

export async function removeSamples() {
  const changed = new Set(app.prefs.filter(isChanged).map((item) => item.id))
  for (const name of COLLECTIONS)
    for (const item of [...app[name]]) if (item.id.startsWith('sample-') && !(name === 'prefs' && changed.has(item.id))) await remove(name, item.id)
}
