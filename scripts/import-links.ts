/**
 * Turns private/links.txt and private/written.json into a file for Recipes → Import a file.
 * Run it with: npm run import:links
 * Reads each page once, for private use. Results stay in private/, which Git ignores.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { recipeFromHtml, type PageRecipe } from '../src/lib/logic/recipePage.ts'

const DIR = process.argv[2] ?? 'private'
const DEFAULT_SERVINGS = 2

interface Source { title: string; sourceUrl?: string; servings?: number; notes?: string; ingredients?: string[]; steps?: string[] }
type Result = { status: 'ok'; recipe: PageRecipe } | { status: 'gone' | 'blocked' | 'no recipe data' | 'unreachable'; detail: string }

const links: Source[] = readFileSync(`${DIR}/links.txt`, 'utf8')
  .split('\n')
  .filter((line) => line.trim() && !line.startsWith('#'))
  .map((line) => {
    const [title, sourceUrl, servings, notes] = line.split(' |').map((part) => part.trim())
    return { title, sourceUrl, servings: Number(servings) || undefined, notes }
  })
const written: Source[] = JSON.parse(readFileSync(`${DIR}/written.json`, 'utf8'))

async function load(url: string): Promise<Result> {
  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(20_000),
      headers: { 'user-agent': 'Mozilla/5.0 (compatible; personal recipe importer)', accept: 'text/html' },
    })
    if ([404, 410].includes(response.status)) return { status: 'gone', detail: `HTTP ${response.status}` }
    if (!response.ok) return { status: 'blocked', detail: `HTTP ${response.status}` }
    const recipe = recipeFromHtml(await response.text())
    return recipe ? { status: 'ok', recipe } : { status: 'no recipe data', detail: response.redirected ? `now leads to ${response.url}` : '' }
  } catch (error) {
    const cause = (error as Error & { cause?: { code?: string } }).cause?.code
    return { status: 'unreachable', detail: cause ?? (error as Error).name }
  }
}

// Different sites at the same time, but one page at a time per site.
const results = new Map<string, Result>()
const byHost = Map.groupBy(links, (link) => new URL(link.sourceUrl!).host.replace(/^www\./, ''))
let done = 0
await Promise.all(
  [...byHost.values()].map(async (group) => {
    for (const { sourceUrl } of group) {
      results.set(sourceUrl!, await load(sourceUrl!))
      process.stdout.write(`\r${++done} of ${links.length} pages`)
      if (group.length > 1) await new Promise((resolve) => setTimeout(resolve, 500))
    }
  }),
)
console.log()

const slug = (text: string) => text.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const recipes = [...links, ...written].map((source) => {
  const result = source.sourceUrl ? results.get(source.sourceUrl) : undefined
  const page = result?.status === 'ok' ? result.recipe : undefined
  return {
    id: `doc-${slug(source.title)}`,
    title: source.title,
    servings: source.servings ?? page?.servings ?? DEFAULT_SERVINGS,
    sourceUrl: source.sourceUrl ?? '',
    ingredients: source.ingredients ?? page?.ingredients ?? [],
    steps: source.steps ?? page?.steps ?? [],
    notes: source.notes ?? '',
  }
})
if (new Set(recipes.map((recipe) => recipe.id)).size !== recipes.length) throw new Error('Two recipes have the same title.')
writeFileSync(`${DIR}/import.json`, JSON.stringify({ app: 'dinnertime', version: 1, data: { recipes } }, null, 2))

const section = (heading: string, lines: string[]) => (lines.length ? `## ${heading} (${lines.length})\n\n${lines.map((line) => `- ${line}`).join('\n')}\n\n` : '')
const failed = (status: Result['status']) =>
  links.flatMap((link) => {
    const result = results.get(link.sourceUrl!)!
    return result.status === status && result.status !== 'ok' ? [`${link.title}: ${link.sourceUrl}${result.detail ? ` (${result.detail})` : ''}`] : []
  })
const ok = links.filter((link) => results.get(link.sourceUrl!)?.status === 'ok')
const report =
  `# Recipe import\n\n${ok.length} of ${links.length} links imported, plus ${written.length} recipes from the document.\n\n` +
  section('Page is gone', failed('gone')) +
  section('Site unreachable', failed('unreachable')) +
  section('Site refused or failed', failed('blocked')) +
  section('Page opens, but no recipe data found', failed('no recipe data')) +
  section(`Servings not stated, set to ${DEFAULT_SERVINGS}`, [
    ...ok.filter((link) => { const r = results.get(link.sourceUrl!)!; return !link.servings && r.status === 'ok' && !r.recipe.servings }),
    ...written.filter((item) => !item.servings && item.ingredients),
  ].map((item) => item.title)) +
  section('Only a title, no ingredients', written.filter((item) => !item.ingredients).map((item) => item.title))
writeFileSync(`${DIR}/import-report.md`, report)
console.log(`${ok.length} of ${links.length} links imported. Files: ${DIR}/import.json and ${DIR}/import-report.md`)
