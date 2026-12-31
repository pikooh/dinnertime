import { expect, it } from 'vitest'
import { recipeSlugs, slugify } from './slugs'

it.each([
  ['Älplermagronen mit Apfelmus', 'aelplermagronen-mit-apfelmus'],
  ['A\u0308lpler', 'aelpler'],
  ['  Crème brûlée (süss!) ', 'creme-brulee-suess'],
  ['Shepherd’s Pie & Peas', 'shepherds-pie-peas'],
  ['麻婆豆腐', ''],
])('writes %s as %s', (title, slug) => expect(slugify(title)).toBe(slug))

it('uses the id when the name is not enough', () => {
  const titles = { 1: 'Pasta', 2: 'pasta!', 3: 'New', 4: '麻婆豆腐', 5: 'Soup', 6: 'doc curry', 'doc-curry': 'Curry' }
  const slugs = recipeSlugs(Object.entries(titles).map(([id, title]) => ({ id, title })))
  expect(Object.fromEntries(slugs)).toEqual({ 1: '1', 2: '2', 3: '3', 4: '4', 5: 'soup', 6: '6', 'doc-curry': 'curry' })
})
