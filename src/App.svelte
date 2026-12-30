<script lang="ts">
  import { app, connect } from './lib/app.svelte'
  import Recipes from './views/Recipes.svelte'
  import RecipeEditor from './views/RecipeEditor.svelte'
  import Shopping from './views/Shopping.svelte'
  import Tonight from './views/Tonight.svelte'
  import Week from './views/Week.svelte'

  const TABS = [['tonight', 'Tonight'], ['week', 'Week'], ['shopping', 'Shopping'], ['recipes', 'Recipes']]
  let route = $state(location.hash.slice(1) || 'tonight')
  const [view, id] = $derived(route.split('/'))

  $effect(connect)
</script>

<svelte:window onhashchange={() => { route = location.hash.slice(1) || 'tonight'; scrollTo(0, 0) }} />

<nav aria-label="Main">
  <strong>Dinnertime</strong>
  {#each TABS as [name, label]}
    <a href="#{name}" aria-current={view === name ? 'page' : undefined}>{label}</a>
  {/each}
</nav>

{#if app.error}
  <p class="error" role="alert">
    Something went wrong: {app.error}
    <button onclick={() => (app.error = '')}>Dismiss</button>
  </p>
{/if}

<main>
  {#if view === 'week'}<Week />
  {:else if view === 'shopping'}<Shopping />
  {:else if view === 'recipes' && id}{#key id}<RecipeEditor {id} />{/key}
  {:else if view === 'recipes'}<Recipes />
  {:else}<Tonight />{/if}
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
    nav strong { display: none; }
    nav a { padding: 11px 12px; }
    main { padding: 24px 16px calc(96px + env(safe-area-inset-bottom)); }
  }
</style>
