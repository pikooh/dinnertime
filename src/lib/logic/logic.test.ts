import { describe, expect, it } from 'vitest'
import type { Check, Meal, Pref, Recipe } from '../types'
import { addDays, isDate, weekStart } from './dates'
import { importText } from './importText'
import { formatAmount, ingredientKey, parseIngredient, parsePack, scaleLine } from './ingredients'
import { amountsOf, buildShopping, describeBuy, describeSpare, isCovered, leftoverNotes } from './shopping'

const recipe = (id: string, ingredients: string[], servings = 2): Recipe => ({
  id, title: id, servings, ingredients, steps: [], notes: '', sourceUrl: '',
})
const meal = (recipeId: string, date: string, servings = 2): Meal => ({
  id: `${date}-${recipeId}`, date, recipeId, title: recipeId, servings,
})
const MON = '2027-01-04'
const THU = '2027-01-07'

describe('parseIngredient', () => {
  it.each([
    ['200g Mehl', 200, 'g', 'Mehl'],
    ['1,5 kg Kartoffeln', 1500, 'g', 'Kartoffeln'],
    ["1'000 g Mehl", 1000, 'g', 'Mehl'],
    ['2 dl Rahm', 200, 'ml', 'Rahm'],
    ['1 ½ Gurken', 1.5, 'count', 'Gurken'],
    ['1 1/2 Gurken', 1.5, 'count', 'Gurken'],
    ['2 Zehe/n Knoblauch', 2, 'Zehe', 'Knoblauch'],
    ['2 garlic cloves, minced', 2, 'Zehe', 'garlic'],
    ['1 kl. Dose/n Mais', 1, 'Dose', 'Mais'],
    ['1/2 c. heavy cream', 0.5, 'Tasse', 'heavy cream'],
    ['1 EL, gehäuft Tomatenmark', 3, 'TL', 'Tomatenmark'],
    ['1 (15 ounce) can chickpeas, drained', 1, 'Dose', 'chickpeas'],
    ['200g/ 7oz chicken breast', 200, 'g', 'chicken breast'],
    ['3 m.-große Zwiebeln', 3, 'count', 'Zwiebeln'],
    ['Pinch of garlic powder', 1, 'Prise', 'garlic powder'],
    ['2 cups Mayo ((or store-bought))', 2, 'Tasse', 'Mayo'],
    ['½ Kopf Brokkoli', 0.5, 'count', 'Brokkoli'],
    ['~3 Eier', 3, 'count', 'Eier'],
    ['8 ounces pasta', 226.8, 'g', 'pasta'],
    ['2 tablespoons olive oil', 6, 'TL', 'olive oil'],
    ['½ Gurke', 0.5, 'count', 'Gurke'],
    ['eine halbe Gurke', 0.5, 'count', 'Gurke'],
    ['2-3 Tomaten', 3, 'count', 'Tomaten'],
    ['ca. 2 EL Olivenöl', 6, 'TL', 'Olivenöl'],
    ['1 Bund Petersilie, gehackt', 1, 'Bund', 'Petersilie'],
    ['2 cloves of garlic', 2, 'Zehe', 'garlic'],
    ['2 onions finely chopped', 2, 'count', 'onions'],
    ['1 cup additional sliced green onion', 1, 'Tasse', 'additional sliced green onion'],
    ['1 cup Kimchi (optional', 1, 'Tasse', 'Kimchi'],
    ['2 EL Butter zum Braten', 6, 'TL', 'Butter'],
    ['1 Dose Tomaten (400 g)', 1, 'Dose', 'Tomaten'],
  ])('%s', (line, amount, dim, name) => {
    const item = parseIngredient(line)
    expect(item.amount).toBeCloseTo(amount)
    expect(item.dim).toBe(dim)
    expect(item.name).toBe(name)
  })
  it('keeps lines without an amount whole', () => {
    expect(parseIngredient('Salz, Pfeffer')).toMatchObject({ amount: null, name: 'Salz, Pfeffer', heading: false })
    expect(parseIngredient('Parsley, for garnish')).toMatchObject({ name: 'Parsley', note: 'for garnish' })
    expect(parseIngredient('Sauce:').heading).toBe(true)
  })
})

it('matches singular and plural', () => {
  for (const [a, b] of [['Gurke', 'Gurken'], ['Zwiebel', 'zwiebeln'], ['Ei', 'Eier'], ['tomato', 'tomatoes'], ['onion', 'onions'],
    ['cucumber', 'Gurken'], ['Rüebli', 'carrots'], ['Sahne', 'Rahm'], ['Süßkartoffeln', 'sweet potato'], ['Crème fraîche', 'Creme Fraiche']])
    expect(ingredientKey(a)).toBe(ingredientKey(b))
})

it('formats and scales amounts', () => {
  expect(formatAmount('ml', 250)).toBe('2.5 dl')
  expect(formatAmount('g', 1250)).toBe('1.25 kg')
  expect(formatAmount('count', 1.5)).toBe('1½')
  expect(scaleLine('1 Gurke, geschält', 0.5)).toBe('½ Gurke, geschält')
  expect(scaleLine('2-3 Tomaten', 1)).toBe('2-3 Tomaten')
  expect(scaleLine('Salz', 2)).toBe('Salz')
  expect(parsePack('200 g')).toEqual({ dim: 'g', amount: 200 })
  expect(parsePack('6')).toEqual({ dim: 'count', amount: 6 })
  expect(parsePack('big')).toBeNull()
})

describe('shopping list', () => {
  const recipes = [recipe('Tzatziki', ['½ Gurke', '150 g Feta', 'Salz']), recipe('Salat', ['1 Gurke', '100 g Feta', '1 EL Feta'])]
  const meals = [meal('Salat', THU), meal('Tzatziki', MON)]
  const find = (lines: ReturnType<typeof buildShopping>, key: string) => lines.find((line) => line.key === key)!

  it('adds up across recipes and rounds up to whole items', () => {
    const gurke = find(buildShopping(meals, recipes, []), 'gurke')
    expect(describeBuy(gurke)).toBe('2')
    expect(describeSpare(gurke)).toBe('need 1½, ½ spare')
    expect(gurke.sources.map((source) => source.title)).toEqual(['Tzatziki', 'Salat'])
  })
  it('keeps different units side by side', () => {
    expect(describeBuy(find(buildShopping(meals, recipes, []), 'feta'))).toBe('250 g + 1 tbsp')
  })
  it('uses the pack size', () => {
    const prefs: Pref[] = [{ id: 'feta', key: 'feta', staple: false, pack: { dim: 'g', amount: 200 } }]
    expect(describeBuy(find(buildShopping(meals, recipes, prefs), 'feta'))).toBe('2 × 200 g + 1 tbsp')
  })
  it('reads salt and pepper as two things and never buys water', () => {
    const lines = buildShopping([meal('S', MON)], [recipe('S', ['Salt and freshly ground black pepper, to taste', '1 l Wasser', 'Pfeffer'])], [])
    expect(lines.map((line) => line.key)).toEqual(['pfeffer', 'salz'])
    expect(lines.map((line) => line.name)).toEqual(['black pepper', 'salt'])
  })
  it('keeps "rote Zwiebel" apart from "Zwiebel"', () => {
    expect(ingredientKey('red onions')).not.toBe(ingredientKey('onions'))
  })
  it('shows English names and units, whatever the recipe uses', () => {
    const lines = buildShopping([meal('S', MON)], [recipe('S', ['2 Dosen Kichererbsen', '1 Bund Petersilie', '3 cucumbers', '1 Zimtblüte'])], [])
    expect(lines.map((line) => `${describeBuy(line)} ${line.name}`)).toEqual(['2 cans chickpeas', '3 cucumber', '1 bunch parsley', '1 Zimtblüte'])
  })
  it('scales to servings', () => {
    const lines = buildShopping([meal('Tzatziki', MON, 4)], recipes, [])
    expect(find(lines, 'gurke').parts[0]).toMatchObject({ need: 1, buy: 1 })
  })
  it('does not buy extra because of rounding errors', () => {
    const thirds = [recipe('A', ['1 Gurke'], 3)]
    const lines = buildShopping([meal('A', MON, 1), meal('A', THU, 1), meal('A', '2027-01-08', 1)], thirds, [])
    expect(lines[0].parts[0].buy).toBe(1)
  })
  it('drops a tick when the plan needs more', () => {
    const before = find(buildShopping([meals[1]], recipes, []), 'gurke')
    const check: Check = { id: 'x', week: MON, key: 'gurke', state: 'bought', amounts: amountsOf(before) }
    expect(isCovered(before, check)).toBe(true)
    expect(isCovered(find(buildShopping(meals, recipes, []), 'gurke'), check)).toBe(false)
  })

  it('tells the cook what to keep', () => {
    const lines = buildShopping(meals, recipes, [])
    expect(leftoverNotes(`${MON}-Tzatziki`, lines).get('gurke')).toBe('Use ½, keep 1 for Thu (Salat). ½ more is spare')
    expect(leftoverNotes(`${THU}-Salat`, lines).get('gurke')).toBe('Use 1, ½ left over with no plan')
    expect(leftoverNotes(`${THU}-Salat`, lines, new Set(['gurke'])).get('gurke')).toBe('Use up the rest')
    expect(leftoverNotes(`${MON}-Tzatziki`, lines).has('salz')).toBe(false)
  })
})

describe('importText', () => {
  it('reads a recipe with headings', () => {
    const draft = importText(`Älplermagronen
https://example.com/r
Zutaten für 4 Personen
300 g Kartoffeln
Salz
Zubereitung
1. Kartoffeln schälen.
2. 20 Minuten kochen.`)
    expect(draft).toEqual({
      title: 'Älplermagronen', servings: 4, sourceUrl: 'https://example.com/r',
      ingredients: ['300 g Kartoffeln', 'Salz'], steps: ['Kartoffeln schälen.', '20 Minuten kochen.'],
    })
  })
  it('copes without headings', () => {
    const draft = importText('Omelette\n3 Eier\n1 EL Butter\nSalz\n1. Eier verquirlen.\nIn der Butter braten.')
    expect(draft.ingredients).toEqual(['3 Eier', '1 EL Butter', 'Salz'])
    expect(draft.steps).toEqual(['Eier verquirlen.', 'In der Butter braten.'])
  })
})

it('recognises dates in links', () => {
  expect(['2026-12-30', '2026-02-30', 'tonight', '2026-1-5'].map(isDate)).toEqual([true, false, false, false])
})

it('handles weeks across new year and clock changes', () => {
  expect(weekStart('2027-01-03')).toBe('2026-12-28')
  expect(weekStart(MON)).toBe(MON)
  expect(addDays('2027-03-27', 2)).toBe('2027-03-29')
})
