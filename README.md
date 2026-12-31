# Dinnertime

Recipes, week plan, shopping list and leftover notes for a two-person household.

```bash
npm install
npm run dev        # http://localhost:5173, with the real login and database
npm run dev:local  # same, but data stays in the browser and no account is needed
npm test        # shopping, leftover and import logic
npm run test:rules    # access rules, against a local emulator (needs Java 25)
npm run deploy:rules  # publish firestore.rules
npm run check   # types
npm run build   # static site in dist/
```

## How it fits together

- `src/lib/logic/`: plain functions, no UI or storage. Reads ingredient lines, adds them up, works out leftovers.
- `src/lib/services/`: login, database and calendar behind three small interfaces, `Auth`, `Store` and `Calendar`. `index.ts` picks the providers.
- `firestore.rules`: who may read and write. The allowed email addresses are in the database itself, in `access/members`.
- `src/lib/app.svelte.ts`: live data shared by the views.
- `src/views/`: Tonight, Week, Shopping, Recipes.

Data is in Firestore, with an offline copy on each device until you sign out. Views never talk to a provider directly.

Every push to `main` is checked, tested (access rules too) and published to GitHub Pages. The rules themselves are published separately with `npm run deploy:rules`.

`npm run import:links` fetches recipes listed in `private/links.txt` and writes an import file. `private/` is never committed.

## Worth knowing

- Names that mean the same ("Rahm", "Sahne", "cream") are listed in `src/lib/logic/synonyms.ts`. Each line starts with the English name used on the shopping list and for the Migros search. Anything not listed there stays on its own line, as written. "Rote Zwiebel" and "Zwiebel" are kept apart on purpose.
- Different units are shown side by side, never converted (200 g + 1 tbsp).
- Weeks run Monday to Sunday. Leftovers are not carried into the next week.
- Calendar entries go one way, from the app to Google Calendar, when someone presses the button. The Google Calendar API must be switched on in the Google Cloud project. Google's permission lasts an hour and is never saved.
- Never commit exports: this repo is meant to be public.

## Next

Recipe import by link.
