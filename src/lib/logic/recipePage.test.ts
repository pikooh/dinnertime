import { expect, it } from 'vitest'
import { recipeFromHtml } from './recipePage'

const page = (data: unknown) => `<html><script type="application/ld+json">${JSON.stringify(data)}</script></html>`

it('finds a recipe nested in a graph', () => {
  const html = '<script type="application/ld+json">{broken</script>' + page({
    '@graph': [{ '@type': 'WebPage' }, {
      '@type': ['Recipe'], name: 'Soup &amp; Bread', recipeYield: ['4', '4 servings'],
      recipeIngredient: ['2 Zwiebel(n) , rot', '&frac12; cup milk', ''],
      recipeInstructions: [
        { '@type': 'HowToSection', name: 'Soup', itemListElement: [{ '@type': 'HowToStep', text: '<p>Chop.</p>' }] },
        { '@type': 'HowToStep', text: 'Cook at 180&#176;C.' },
      ],
    }],
  })
  expect(recipeFromHtml(html)).toEqual({
    title: 'Soup & Bread', servings: 4, ingredients: ['2 Zwiebeln, rot', '½ cup milk'], steps: ['Chop.', 'Cook at 180°C.'],
  })
})
it('splits instructions given as one text', () => {
  const html = page({ '@type': 'Recipe', recipeIngredient: ['1 Ei'], recipeInstructions: 'Kochen.\r\n\r\nSchälen.', recipeYield: 'Für 2 Personen' })
  expect(recipeFromHtml(html)).toMatchObject({ steps: ['Kochen.', 'Schälen.'], servings: 2 })
})
it('returns nothing without usable data', () => {
  expect(recipeFromHtml('<p>404</p>')).toBeNull()
  expect(recipeFromHtml(page({ '@type': 'Recipe', name: 'Empty' }))).toBeNull()
})
