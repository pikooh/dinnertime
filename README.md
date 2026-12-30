# Dinnertime

Recipes, week plan, shopping list and leftover notes for a two-person household.

```bash
npm install
npm run dev     # http://localhost:5173
npm test        # shopping, leftover and import logic
npm run check   # types
npm run build   # static site in dist/
```

## How it fits together

- `src/lib/logic/`: plain functions, no UI or storage. Reads ingredient lines, adds them up, works out leftovers.
- `src/lib/services/`: the database behind one small `Store` interface. `index.ts` picks the provider.
- `src/lib/app.svelte.ts`: live data shared by the views.
- `src/views/`: Tonight, Week, Shopping, Recipes.

Data is currently kept in the browser's local storage. Views never talk to a provider directly.

## Worth knowing

- Different names are different ingredients: "rote Zwiebel" and "Zwiebel" stay on separate lines. Singular and plural are matched.
- Different units are shown side by side, never converted (200 g + 1 EL).
- Weeks run Monday to Sunday. Leftovers are not carried into the next week.
- Never commit exports: this repo is meant to be public.

## Next

1. Firebase: Google login, shared data, access rules
2. Publish to GitHub Pages
3. Bring over existing recipes
4. Optional Google Calendar entries and recipe import by link
