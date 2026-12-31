const GERMAN: Record<string, string> = { ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss', œ: 'oe', æ: 'ae', ø: 'o' }

/** "Älplermagronen mit Apfelmus" → "aelplermagronen-mit-apfelmus" */
export const slugify = (title: string) =>
  title
    .normalize('NFC')
    .toLowerCase()
    .replace(/[äöüßœæø]/g, (letter) => GERMAN[letter])
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

/**
 * Recipe id → what stands in its link. That is the name, or the id if the name can't be used:
 * two recipes share it, it has no usable letters, or it already means something else.
 */
export function recipeSlugs(recipes: { id: string; title: string }[]): Map<string, string> {
  const slugs = recipes.map(({ id, title }) => [id, slugify(title)] as const)
  const count = new Map<string, number>()
  for (const [, slug] of slugs) count.set(slug, (count.get(slug) ?? 0) + 1)
  const taken = new Set(['', 'new', ...recipes.map(({ id }) => id)])
  return new Map(slugs.map(([id, slug]) => [id, count.get(slug)! > 1 || taken.has(slug) ? id : slug]))
}
