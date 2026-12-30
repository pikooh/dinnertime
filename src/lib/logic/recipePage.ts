import { joinPlurals } from './ingredients.ts'

/** Finds the structured recipe data (schema.org) that many sites include for search engines. */

export interface PageRecipe {
  title: string
  servings: number | null
  ingredients: string[]
  steps: string[]
}

export function recipeFromHtml(html: string): PageRecipe | null {
  for (const [, json] of html.matchAll(/<script[^>]*type\s*=\s*["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi)) {
    let data: unknown
    try {
      // Some sites put raw line breaks inside JSON strings.
      data = JSON.parse(json.replace(/[\u0000-\u001f]+/g, ' '))
    } catch {
      continue
    }
    const recipe = findRecipe(data)
    if (!recipe) continue
    const ingredients = asList(recipe.recipeIngredient ?? recipe.ingredients).map(cleanIngredient).filter(Boolean)
    if (!ingredients.length) continue
    return {
      title: clean(recipe.name),
      servings: readServings(recipe.recipeYield),
      ingredients,
      steps: readSteps(recipe.recipeInstructions),
    }
  }
  return null
}

const asList = (value: any): any[] => (value == null ? [] : Array.isArray(value) ? value : [value])

function findRecipe(data: any, depth = 0): any {
  if (!data || typeof data !== 'object' || depth > 6) return null
  if (!Array.isArray(data) && asList(data['@type']).includes('Recipe')) return data
  for (const value of Object.values(data)) {
    const found = findRecipe(value, depth + 1)
    if (found) return found
  }
  return null
}

function readServings(value: any): number | null {
  for (const item of asList(value)) {
    const number = Number(/\d+/.exec(String(item))?.[0])
    if (number > 0 && number <= 50) return number
  }
  return null
}

function readSteps(value: any): string[] {
  return asList(value).flatMap((item) => {
    if (typeof item === 'string')
      return item.split(/\r?\n|<\/(?:p|li)>|<br\s*\/?>/i).map(clean).filter(Boolean)
    if (item?.itemListElement) return readSteps(item.itemListElement)
    return readSteps(item?.text ?? item?.name)
  })
}

const ENTITIES: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', deg: '°', ndash: '–', mdash: '–', rsquo: '’', lsquo: '‘',
  frac12: '½', frac14: '¼', frac34: '¾', auml: 'ä', ouml: 'ö', uuml: 'ü', Auml: 'Ä', Ouml: 'Ö', Uuml: 'Ü', szlig: 'ß', eacute: 'é', egrave: 'è',
}

function clean(value: unknown): string {
  let text = String(value ?? '')
  // Twice, because some sites encode their entities twice.
  for (let i = 0; i < 2; i++)
    text = text
      .replace(/<[^>]*>/g, ' ')
      .replace(/&#(x?)([0-9a-f]+);/gi, (_, hex, code) => {
        const point = parseInt(code, hex ? 16 : 10)
        return point > 0 && point <= 0x10ffff ? String.fromCodePoint(point) : ''
      })
      .replace(/&(\w+);/g, (all, name) => ENTITIES[name] ?? all)
  return text.replace(/\s+/g, ' ').trim()
}

/** "2 Zwiebel(n) , rot" → "2 Zwiebeln, rot" */
const cleanIngredient = (value: unknown) =>
  joinPlurals(clean(value)).replace(/\s+,/g, ',').replace(/^▢\s*/, '')
