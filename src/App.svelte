<script lang="ts">
  import { untrack } from 'svelte'
  import { app, connect, isLoaded, recipeAt, signIn, signOut, watchUser } from './lib/app.svelte'
  import Recipes from './views/Recipes.svelte'
  import { isDate, today } from './lib/logic/dates'
  import RecipeEditor from './views/RecipeEditor.svelte'
  import RecipePage from './views/RecipePage.svelte'
  import Shopping from './views/Shopping.svelte'
  import Tonight from './views/Tonight.svelte'
  import Week from './views/Week.svelte'

  const TABS = [['tonight', 'Tonight'], ['week', 'Week'], ['shopping', 'Shopping'], ['recipes', 'Recipes']]
  let route = $state(location.hash.slice(1) || 'tonight')
  // #tonight, #2026-12-30, #week, #shopping, #recipes, #recipes/new, #recipes/NAME, #recipes/ID, #recipes/ID/edit, #recipes/ID/edit/2026-12-30
  const [first, id, mode, from] = $derived(route.split('/'))
  const view = $derived(isDate(first) ? 'tonight' : first)

  // Links work with the name or the id. Show the name while reading, and the id while editing, since the name may change.
  const recipe = $derived(view === 'recipes' && id && id !== 'new' ? recipeAt(id) : undefined)
  $effect(() => {
    if (!recipe) return
    const link = mode === 'edit' ? recipe.id : app.slugs.get(recipe.id)!
    if (link === id) return
    route = [first, link, mode, from].filter(Boolean).join('/')
    history.replaceState(history.state, '', `#${route}`)
  })

  $effect(watchUser)
  const userId = $derived(app.user?.id)
  $effect(() => {
    if (userId) return untrack(connect)
  })
</script>

<svelte:window onhashchange={() => { route = location.hash.slice(1) || 'tonight'; scrollTo(0, 0) }} />

<nav aria-label="Main" class={{ bare: !userId || app.denied }}>
  <strong>Dinnertime</strong>
  {#if userId && !app.denied}{#each TABS as [name, label]}
    <a href="#{name}" aria-current={view === name ? 'page' : undefined}>{label}</a>
  {/each}{/if}
</nav>

{#if app.error}
  <p class="error" role="alert">
    Something went wrong: {app.error}
    <button onclick={() => (app.error = '')}>Dismiss</button>
  </p>
{/if}

<main>
  {#if app.user === undefined}<p class="muted">Loading…</p>
  {:else if app.user === null}
    <div class="empty">
      <h1>What’s for dinner?</h1>
      <p>Sign in to see your recipes, week plan and shopping list.</p>
      <button class="primary" onclick={signIn}>Sign in with Google</button>
    </div>
  {:else if app.denied}
    <div class="empty">
      <h1>No access</h1>
      <p>{app.user.email} is not on the list for this kitchen. If you have another Google account, sign out and try that one.</p>
      <button class="primary" onclick={signOut}>Sign out</button>
    </div>
  {:else if !isLoaded()}<p class="muted">Loading your recipes…</p>
  {:else if view === 'week'}<Week />
  {:else if view === 'shopping'}<Shopping />
  {:else if view === 'recipes' && (id === 'new' || mode === 'edit')}{#key id}<RecipeEditor {id} back={from && isDate(from) ? from : id === 'new' ? 'recipes' : `recipes/${id}`} />{/key}
  {:else if view === 'recipes' && id}{#key recipe?.id}<RecipePage {recipe} />{/key}
  {:else if view === 'recipes'}<Recipes />
  {:else}<Tonight date={isDate(first) ? first : today()} />{/if}
</main>

<style>
  nav { background: var(--green); color: #fff; display: flex; gap: 4px; align-items: center; padding: 8px max(16px, calc(50vw - 450px)); position: sticky; top: 0; z-index: 2; }
  nav strong { font-size: 20px; margin-right: auto; }
  nav a { color: #fff; text-decoration: none; padding: 10px 14px; border-radius: 10px; font-weight: 600; }
  nav a[aria-current] { background: #fff; color: #1d5637; }
  nav a:focus-visible { outline-color: #fff; }
  main { max-width: 932px; margin: 0 auto; padding: 28px 16px 48px; }
  .error { background: var(--tomato); color: var(--bg); padding: 10px 16px; }
  .error button { color: var(--ink); }
  @media (max-width: 600px) {
    nav { position: fixed; inset: auto 0 0; padding: 6px 8px calc(6px + env(safe-area-inset-bottom)); justify-content: space-around; }
    nav:not(.bare) strong { display: none; }
    nav a { padding: 11px 12px; }
    main { padding: 24px 16px calc(96px + env(safe-area-inset-bottom)); }
  }
</style>
