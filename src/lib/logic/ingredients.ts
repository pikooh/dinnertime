/** Reading and writing ingredient lines, in German and English. */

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
unit('g', 1, 'g gr gramm gram grams')
unit('g', 1000, 'kg kilo')
unit('ml', 1, 'ml')
unit('ml', 10, 'cl')
unit('ml', 100, 'dl')
unit('ml', 1000, 'l liter litre')
unit('TL', 1, 'tl teelöffel kl kaffeelöffel tsp')
unit('TL', 3, 'el esslöffel tbsp')
unit('count', 1, 'stück stücke stk st pc pcs')
unit('Bund', 1, 'bund bunch')
unit('Dose', 1, 'dose dosen can cans tin tins')
unit('Pack', 1, 'pack packung packungen päckli päckchen pck pkg beutel')
unit('Glas', 1, 'glas gläser jar jars')
unit('Becher', 1, 'becher')
unit('Zehe', 1, 'zehe zehen clove cloves')
unit('Scheibe', 1, 'scheibe scheiben slice slices')
unit('Zweig', 1, 'zweig zweige sprig sprigs')
unit('Prise', 1, 'prise prisen pinch')
unit('Handvoll', 1, 'handvoll handful')
unit('Tasse', 1, 'tasse tassen cup cups')

/** You can't buy half of these. */
const WHOLE_ONLY = new Set(['count', 'Bund', 'Dose', 'Pack', 'Glas', 'Becher'])
export const defaultPack = (dim: string): number | null => (WHOLE_ONLY.has(dim) ? 1 : null)

const GLYPHS: Record<string, number> = { '½': 1 / 2, '¼': 1 / 4, '¾': 3 / 4, '⅓': 1 / 3, '⅔': 2 / 3, '⅛': 1 / 8 }
const NUM = String.raw`(?:\d+\s+\d+\/\d+|\d+\s*[½¼¾⅓⅔⅛]|\d+\/\d+|[½¼¾⅓⅔⅛]|\d+(?:[.,]\d+)?)`
const LINE = new RegExp(
  String.raw`^(?:ca\.?|circa|etwa|ungefähr|about)?\s*(${NUM})(?:\s*(?:-|–|bis|to)\s*(${NUM}))?\s*(.*)$`,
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

export function parseIngredient(raw: string): Ingredient {
  const text = raw
    .trim()
    .replace(/^[-•*–]\s*/, '')
    .replace(/(\d)['’](\d{3})/g, '$1$2')
    .replace(/^(?:eine?\s+)?halbe[rs]?\s+/i, '½ ')
    .replace(/^half an?\s+/i, '½ ')
  const match = LINE.exec(text)
  if (!match) {
    const heading = text.endsWith(':')
    const { name, note } = splitNote(text.replace(/^(etwas|wenig|ein wenig|some|a little)\s+/i, ''), false)
    return { qty: null, unit: '', dim: 'some', amount: null, name, note, heading }
  }

  // For a range, plan for the larger amount.
  const qty = toNumber(match[2] ?? match[1])
  let rest = match[3]
  let unitText = ''
  let found: Unit = { dim: 'count', factor: 1 }
  const word = /^(\p{L}+)\.?(?:\s+|$)(.*)$/u.exec(rest)
  const known = word && word[2] ? UNITS.get(word[1].toLowerCase()) : undefined
  if (word && known) {
    unitText = known.dim === 'count' ? '' : word[1]
    found = known
    rest = word[2].replace(/^of\s+/i, '')
  }
  const { name, note } = splitNote(rest, true)
  return { qty, unit: unitText, dim: found.dim, amount: qty * found.factor, name, note, heading: false }
}

/** "Zwiebeln (rot), gehackt" → name "Zwiebeln", note "rot, gehackt" */
function splitNote(text: string, atComma: boolean): { name: string; note: string } {
  const notes: string[] = []
  let name = text.replace(/\(([^)]*)\)/g, (_, inner) => {
    notes.push(inner.trim())
    return ' '
  })
  const comma = atComma ? name.indexOf(',') : -1
  if (comma > 0) {
    notes.push(name.slice(comma + 1).trim())
    name = name.slice(0, comma)
  }
  return { name: name.replace(/\s+/g, ' ').trim(), note: notes.filter(Boolean).join(', ') }
}

const IRREGULAR: Record<string, string> = { eier: 'ei', eggs: 'egg', äpfel: 'apfel', nüsse: 'nuss' }

/** Same key = same ingredient, so "Gurke" and "Gurken" end up on one line. */
export function ingredientKey(name: string): string {
  const key = name.toLowerCase().replace(/\s+/g, ' ').trim()
  if (key in IRREGULAR) return IRREGULAR[key]
  if (key.length > 4 && /[elr]n$/.test(key)) return key.slice(0, -1)
  if (key.length > 4 && /oes$/.test(key)) return key.slice(0, -2)
  if (key.length > 3 && /[^s]s$/.test(key)) return key.slice(0, -1)
  return key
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
  if (dim === 'TL' && amount >= 3) return `${formatNumber(amount / 3)} EL`
  return `${formatNumber(amount)} ${dim}`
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
