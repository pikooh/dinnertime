<script lang="ts">
  import { app, signOut } from '../lib/app.svelte'
  import { exportAll, importAll } from '../lib/backup'
  import { hasSamples, removeSamples } from '../lib/samples'
  import ConfirmButton from './ConfirmButton.svelte'
  import Welcome from './Welcome.svelte'

  let search = $state('')
  let message = $state('')
  let onlyIncomplete = $state(false)
  const incomplete = $derived(app.recipes.filter((recipe) => !recipe.ingredients.length).length)
  const found = $derived.by(() => {
    const words = search.toLowerCase().split(/\s+/).filter(Boolean)
    return app.recipes
      .filter((recipe) => !(onlyIncomplete && incomplete) || !recipe.ingredients.length)
      .filter((recipe) => {
        const text = [recipe.title, recipe.notes, ...recipe.ingredients].join(' ').toLowerCase()
        return words.every((word) => text.includes(word))
      })
      .sort((a, b) => a.title.localeCompare(b.title, 'de'))
  })

  async function restore(event: Event & { currentTarget: HTMLInputElement }) {
    const input = event.currentTarget
    const file = input.files?.[0]
    if (file) message = await importAll(await file.text())
    input.value = ''
  }
</script>

<div class="stack">
  <div class="row between"><h1>Recipes</h1><a class="button primary" href="#recipes/new">Add a recipe</a></div>

  {#if app.recipes.length}
    <input id="recipe-search" type="search" aria-label="Search recipes" placeholder="Search by name or ingredient" bind:value={search} />
    {#if incomplete}
      <label class="row"><input id="only-incomplete" type="checkbox" bind:checked={onlyIncomplete} /> Only show the {incomplete} without ingredients</label>
    {/if}
    <ul>
      {#each found as recipe (recipe.id)}
        <li>
          <a class="view" href="#recipes/{app.slugs.get(recipe.id)}"><b>{recipe.title}</b><span class="muted small">{[recipe.ingredients.length ? '' : 'No ingredients yet', recipe.notes].filter(Boolean).join(' · ') || `${recipe.ingredients.length} ingredients`}</span></a>
          <a class="button" href="#recipes/{recipe.id}/edit" aria-label="Edit {recipe.title}">Edit</a>
        </li>
      {:else}
        <li class="muted">No recipe matches “{search}”.</li>
      {/each}
    </ul>
  {:else}
    <Welcome />
  {/if}

  <section class="empty">
    <h2>Backup</h2>
    <p>Save a copy of everything in one file, or bring one back.</p>
    <div class="row">
      <button onclick={exportAll}>Export everything</button>
      <label class="button">Import a file<input id="restore" type="file" accept=".json,application/json" onchange={restore} /></label>
      {#if hasSamples()}<ConfirmButton label="Remove samples" confirm="Yes, remove samples" onconfirm={removeSamples} />{/if}
    </div>
    {#if message}<p role="status">{message}</p>{/if}
  </section>
  <div class="row between muted">
    <span>{app.user?.email ? `Signed in as ${app.user.email}` : app.user?.name}</span>
    {#if app.user?.email}<button class="plain" onclick={signOut}>Sign out</button>{/if}
  </div>
</div>

<style>
  li { display: flex; align-items: center; gap: 12px; border-bottom: 1px solid var(--line); }
  .view { flex: 1; min-width: 0; display: grid; padding: 12px 0; color: inherit; text-decoration: none; }
  .view:hover b { text-decoration: underline; }
  section { margin-top: 24px; }
  label { position: relative; overflow: hidden; }
  label input[type='file'] { position: absolute; inset: 0; opacity: 0; cursor: pointer; }
  label:focus-within { outline: 3px solid var(--tomato); outline-offset: 2px; }
</style>
