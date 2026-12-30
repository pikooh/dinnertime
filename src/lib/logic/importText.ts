import { parseIngredient } from './ingredients'

export interface Draft {
  title: string
  servings: number | null
  sourceUrl: string
  ingredients: string[]
  steps: string[]
}

const INGREDIENTS = /^(zutaten|ingredients)\b/i
const STEPS = /^(zubereitung|anleitung|so wird'?s gemacht|und so wird'?s gemacht|schritte|method|instructions|directions|preparation|steps)\b.{0,20}$/i
const SERVINGS = /(?:für|ergibt|serves|servings:?|portionen:?)\s*(?:ca\.\s*)?(\d+)|(\d+)\s*(?:portionen|personen|pers\.?|servings|people)/i

/** Turns pasted recipe text into a draft for the user to check. Never drops a line it doesn't understand. */
export function importText(text: string): Draft {
  const draft: Draft = { title: '', servings: null, sourceUrl: '', ingredients: [], steps: [] }
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
  const hasHeadings = lines.some((line) => INGREDIENTS.test(line)) && lines.some((line) => STEPS.test(line))
  let section: 'intro' | 'ingredients' | 'steps' = 'intro'

  for (const line of lines) {
    if (/^https?:\/\/\S+$/.test(line)) {
      draft.sourceUrl ||= line
      continue
    }
    const servings = line.length < 60 && section !== 'steps' ? SERVINGS.exec(line) : null
    if (servings && draft.servings === null) draft.servings = Number(servings[1] ?? servings[2]) || null

    if (INGREDIENTS.test(line) && line.length < 60) {
      section = 'ingredients'
      continue
    }
    if (STEPS.test(line)) {
      section = 'steps'
      continue
    }
    if (!draft.title) {
      draft.title = line
      continue
    }
    if (servings) continue

    const item = parseIngredient(line)
    if (hasHeadings) {
      if (section === 'ingredients') draft.ingredients.push(line)
      else draft.steps.push(cleanStep(line))
    } else if (!isNumberedStep(line) && line.length < 70 && (item.qty !== null || (section === 'ingredients' && line.length < 40 && !line.endsWith('.')))) {
      section = 'ingredients'
      draft.ingredients.push(line)
    } else {
      section = 'steps'
      draft.steps.push(cleanStep(line))
    }
  }
  return draft
}

const isNumberedStep = (line: string) => /^\d+[.)]\s+\p{L}/u.test(line)
const cleanStep = (line: string) => line.replace(/^(?:schritt|step)?\s*\d+[.):]\s+/i, '')
