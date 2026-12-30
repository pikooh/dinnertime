/** Reading and writing ingredient lines, in German and English. */
import { ingredientKey } from './synonyms.ts'

export { ingredientKey }

export interface Ingredient {
  /** null when the recipe gives no amount ("Salz") */
  qty: number | null
  /** Unit as written, '' when counted ("2 Gurken") */
  unit: string
  /** What can be added up: 'g', 'ml', 'TL', 'count', or a unit of its own such as 'Bund' */
  dim: string
  /** qty in the dimension's base unit */
  amount: number | null
  name: string
  note: string
  /** A sub-heading such as "Sauce:" */
  heading: boolean
}

interface Unit {
  dim: string
  factor: number
}

const UNITS = new Map<string, Unit>()
function unit(dim: string, factor: number, words: string) {
  for (const word of words.split(' ')) UNITS.set(word, { dim, factor })
}
unit('g', 1, 'g gr gm gramm gram grams')
unit('g', 1000, 'kg kilo')
unit('g', 28.35, 'oz ounce ounces')
unit('g', 453.6, 'lb lbs pound pounds')
unit('ml', 1, 'ml')
unit('ml', 10, 'cl')
unit('ml', 100, 'dl')
unit('ml', 1000, 'l liter litre liters litres')
unit('TL', 1, 'tl teelöffel kl kaffeelöffel tsp teaspoon teaspoons')
unit('TL', 3, 'el esslöffel tbsp tbsps tablespoon tablespoons')
unit('ml', 473, 'pint pints')
unit('count', 1, 'stück stücke stk st pc pcs kopf köpfe head heads')
unit('Bund', 1, 'bund bunch bunches')
unit('Dose', 1, 'dose dosen can cans tin tins')
unit('Pack', 1, 'pack packung packungen päckli päckchen pck pkg pkt packet package packs packages beutel')
unit('Glas', 1, 'glas gläser jar jars')
unit('Becher', 1, 'becher tub tubs')
unit('Zehe', 1, 'zehe zehen clove cloves')
unit('Scheibe', 1, 'scheibe scheiben tranche tranchen slice slices')
unit('Zweig', 1, 'zweig zweige zweiglein sprig sprigs')
unit('Prise', 1, 'prise prisen pinch pinches dash msp')
unit('Handvoll', 1, 'handvoll handful handfuls')
unit('Stange', 1, 'stange stangen stalk stalks')
unit('Kugel', 1, 'kugel kugeln ball balls')
unit('Tasse', 1, 'tasse tassen cup cups c')

/** How units are shown on the shopping list, one and many. The dims themselves are saved with ticks, so they keep their names. */
const ENGLISH_UNITS: Record<string, [string, string]> = {
  TL: ['tsp', 'tsp'], Bund: ['bunch', 'bunches'], Dose: ['can', 'cans'], Pack: ['pack', 'packs'], Glas: ['jar', 'jars'],
  Becher: ['tub', 'tubs'], Zehe: ['clove', 'cloves'], Scheibe: ['slice', 'slices'], Zweig: ['sprig', 'sprigs'],
  Prise: ['pinch', 'pinches'], Handvoll: ['handful', 'handfuls'], Stange: ['stalk', 'stalks'], Kugel: ['ball', 'balls'],
  Tasse: ['cup', 'cups'],
}

/** You can't buy half of these. */
const WHOLE_ONLY = new Set(['count', 'Bund', 'Dose', 'Pack', 'Glas', 'Becher', 'Stange', 'Kugel'])
export const defaultPack = (dim: string): number | null => (WHOLE_ONLY.has(dim) ? 1 : null)

const GLYPHS: Record<string, number> = { '½': 1 / 2, '¼': 1 / 4, '¾': 3 / 4, '⅓': 1 / 3, '⅔': 2 / 3, '⅛': 1 / 8 }
const NUM = String.raw`(?:\d+\s+\d+\/\d+|\d+\s*[½¼¾⅓⅔⅛]|\d+\/\d+|[½¼¾⅓⅔⅛]|\d+(?:[.,]\d+)?)`
const LINE = new RegExp(
  String.raw`^(?:~|ca\.?|circa|etwa|ungefähr|about)?\s*(${NUM})(?:\s*(?:-|–|bis|to)\s*(${NUM}))?\s*(.*)$`,
  'iu',
)

function toNumber(text: string): number {
  let total = 0
  for (const part of text.replace(/([½¼¾⅓⅔⅛])/g, ' $1').trim().split(/\s+/)) {
    if (part in GLYPHS) total += GLYPHS[part]
    else if (part.includes('/')) {
      const [top, bottom] = part.split('/').map(Number)
      total += bottom ? top / bottom : 0
    } else total += Number(part.replace(',', '.'))
  }
  return total
}

const SIZE = String.raw`(?:small|medium|large|big|ripe|fresh|freshly|kl\.|gr\.|m\.-große[rsn]?|(?:klein|groß|gross|mittelgroß|mittelgross|mittler|reif|frisch)e[rsn]?)`
const PREPARED = String.raw`(?:(?:finely|thinly|roughly|coarsely|freshly)\s+)?(?:chopped|sliced|diced|minced|grated|shredded|gehackte[rsn]?|geriebene[rsn]?)`
/** Words before the name that don't change what to buy: "small", "chopped", "frische". */
const DESCRIPTION = new RegExp(String.raw`^(${SIZE}|${PREPARED})[,\s]+(?=\S)`, 'iu')
const NO_AMOUNT = /^(etwas|wenig|ein wenig|einige|some|a little|n\.\s*b\.)\s+/i

/** What some sites write after the name without a comma: "onions finely chopped", "Butter zum Braten" */
const AFTERWARDS = /^(.*?\S)\s+((?:(?:finely|roughly|thinly)\s+)?(?:(?:chopped|sliced|diced|crushed|crumbled|drained|rinsed|separated|peeled)(?=$|\s+(?:and|into)\b)|cut into|to serve|to taste|plus extra|zum braten|für die).*)$/iu

/** "Parsley, for garnish", "Salt, to taste" */
const PURPOSE = /,\s*((?:for|to|zum|zur|nach)\s.*)$/i

function takeDescriptions(text: string, notes: string[]): string {
  for (let match = DESCRIPTION.exec(text); match; match = DESCRIPTION.exec(text)) {
    notes.push(match[1])
    text = text.slice(match[0].length)
  }
  return text
}

/** "Zwiebel(n)" and "Zehe/n", as Chefkoch writes them → "Zwiebeln", "Zehen" */
export const joinPlurals = (text: string) =>
  text.replace(/(\p{L})(?:\((n|en|e|er|s|se|es)\)|\/(n|en|e)(?=\s|$))/gu, (_, letter, a, b) => letter + (a ?? b))

export function parseIngredient(raw: string): Ingredient {
  const text = joinPlurals(raw)
    .trim()
    .replace(/^[-•*–▢]\s*/, '')
    .replace(/^((?:(?:small|large)\s+)?(?:pinch|dash|handful)\b)/i, '1 $1')
    // "200g/ 7oz chicken" gives the amount twice; keep the first
    .replace(/^(\d+\s*\p{L}+)\s*\/\s*[\d.]+\s*(?:oz|lb|g|ml|cups?)\b/iu, '$1')
    .replace(/(\d)['’](\d{3})/g, '$1$2')
    .replace(/^(?:eine?\s+)?halbe[rs]?\s+/i, '½ ')
    .replace(/^half an?\s+/i, '½ ')
  const match = LINE.exec(text)
  if (!match) {
    const heading = text.endsWith(':')
    const described: string[] = []
    const { name, note } = splitNote(takeDescriptions(text.replace(NO_AMOUNT, ''), described).replace(PURPOSE, (_, purpose) => {
      described.push(purpose)
      return ''
    }), false)
    return { qty: null, unit: '', dim: 'some', amount: null, name, note: joinNotes(described, note), heading }
  }

  // For a range, plan for the larger amount.
  const qty = toNumber(match[2] ?? match[1])
  const described: string[] = []
  // "1 (15 ounce) can chickpeas"
  let rest = match[3].replace(/^\(([^()]*)\)\s*/, (_, inner) => {
    described.push(inner)
    return ''
  })
  rest = takeDescriptions(rest, described)
  let unitText = ''
  let found: Unit = { dim: 'count', factor: 1 }
  const word = /^(\p{L}+)\.?(?:,?\s*(?:gestr\.|gehäuft|heaped))?(?:\s+|$)(.*)$/u.exec(rest)
  const known = word && word[2] ? UNITS.get(word[1].toLowerCase()) : undefined
  if (word && known) {
    unitText = known.dim === 'count' ? '' : word[1]
    found = known
    rest = word[2].replace(/^of\s+/i, '')
    if (known.dim === 'g') rest = rest.replace(/^(?:can|cans|tin|tins)\s+(?:of\s+)?/i, '')
  }
  const { name, note } = splitNote(takeDescriptions(rest, described), true)
  const item = { qty, unit: unitText, dim: found.dim, amount: qty * found.factor, name, note: joinNotes(described, note), heading: false }
  // "2 Knoblauchzehen" and "2 garlic cloves" mean the same as "2 Zehen Knoblauch"
  if (/^(knoblauchzehen?|garlic cloves?)$/i.test(name) && ['count', 'Zehe'].includes(item.dim))
    return { ...item, dim: 'Zehe', unit: /^k/i.test(name) ? 'Zehen' : 'cloves', name: /^k/i.test(name) ? 'Knoblauch' : 'garlic' }
  return item
}

const joinNotes = (described: string[], note: string) => [...described, note].filter(Boolean).join(', ')

/** "Zwiebeln (rot), gehackt" → name "Zwiebeln", note "rot, gehackt" */
function splitNote(text: string, atComma: boolean): { name: string; note: string } {
  const notes: string[] = []
  let name = text
  // From the inside out, since some sites write ((optional))
  for (let before = ''; before !== name; ) {
    before = name
    name = name.replace(/\(([^()]*)\)/g, (_, inner) => {
      if (inner.trim()) notes.unshift(inner.trim().replace(/^,\s*/, ''))
      return ' '
    })
  }
  // "Kimchi (optional" with the closing bracket lost
  name = name.replace(/\s\(([^()]*)$/, (_, inner) => {
    notes.push(inner.trim())
    return ''
  })
  const comma = atComma ? name.indexOf(',') : -1
  if (comma > 0) {
    notes.push(name.slice(comma + 1).trim())
    name = name.slice(0, comma)
  }
  name = name.replace(/\s+/g, ' ').trim()
  const after = AFTERWARDS.exec(name)
  if (after) {
    name = after[1]
    notes.unshift(after[2])
  }
  return { name, note: notes.filter(Boolean).join(', ') }
}

const FRACTIONS: [number, string][] = [
  [1 / 8, '⅛'], [1 / 4, '¼'], [1 / 3, '⅓'], [1 / 2, '½'], [2 / 3, '⅔'], [3 / 4, '¾'],
]

export function formatNumber(value: number): string {
  const whole = Math.floor(value + 0.02)
  const rest = value - whole
  if (Math.abs(rest) <= 0.02) return String(whole)
  if (value < 10) {
    const fraction = FRACTIONS.find(([number]) => Math.abs(rest - number) < 0.03)
    if (fraction) return (whole ? whole : '') + fraction[1]
  }
  return String(Number(value.toFixed(value < 1 ? 2 : 1)))
}

/** A summed amount in a unit people would use. */
export function formatAmount(dim: string, amount: number): string {
  if (dim === 'count') return formatNumber(amount)
  if (dim === 'g') return amount >= 1000 ? `${Number((amount / 1000).toFixed(2))} kg` : `${Math.round(amount)} g`
  if (dim === 'ml') {
    if (amount >= 1000) return `${Number((amount / 1000).toFixed(2))} l`
    return amount >= 100 ? `${Number((amount / 100).toFixed(1))} dl` : `${Math.round(amount)} ml`
  }
  if (dim === 'TL' && amount >= 3) return `${formatNumber(amount / 3)} tbsp`
  const [one, many] = ENGLISH_UNITS[dim] ?? [dim, dim]
  return `${formatNumber(amount)} ${amount > 1.02 ? many : one}`
}

/** One recipe line for a different number of servings. Unscaled lines stay exactly as written. */
export function scaleLine(raw: string, factor: number): string {
  const item = parseIngredient(raw)
  if (item.qty === null || Math.abs(factor - 1) < 0.001) return raw.trim()
  const qty = item.qty * factor
  const shown = item.dim === 'g' || item.unit.toLowerCase() === 'ml'
    ? String(qty >= 10 ? Math.round(qty) : Number(qty.toFixed(2)))
    : formatNumber(qty)
  return [shown, item.unit, item.name].filter(Boolean).join(' ') + (item.note ? `, ${item.note}` : '')
}

/** "200 g" or "6" typed as a pack size. */
export function parsePack(text: string): { dim: string; amount: number } | null {
  if (!text.trim()) return null
  const { dim, amount } = parseIngredient(`${text.trim()} x`)
  return amount ? { dim, amount } : null
}

const SALT_AND_PEPPER = /^(?:salz|(?:kosher |sea )?salt)\s*(?:,|und|and|&|\+|u\.)\s*(?:\p{L}+ ){0,3}(?:pfeffer|pepper)\b/iu

/** What one recipe line puts on the shopping list: usually one thing, sometimes two, and nothing for tap water. */
export function shoppingItems(raw: string): Ingredient[] {
  const item = parseIngredient(raw)
  if (item.heading || !item.name || ingredientKey(item.name) === 'wasser') return []
  if (item.qty === null && SALT_AND_PEPPER.test(item.name)) return [{ ...item, name: 'Salz' }, { ...item, name: 'Pfeffer' }]
  return [item]
}
