<script lang="ts">
  import type { Snippet } from 'svelte'
  import { save } from '../lib/app.svelte'
  import { ingredientKey, parseIngredient, scaleLine } from '../lib/logic/ingredients'
  import type { Recipe } from '../lib/types'

  interface Props {
    recipe: Recipe
    servings: number
    /** What to keep for other days, by ingredient key */
    keep?: Map<string, string>
    editHref: string
    /** Shown instead of "For 2" */
    servingsControl?: Snippet
  }
  let { recipe, servings, keep, editHref, servingsControl }: Props = $props()

  let editing = $state(false)
  let draft = $state('')
  async function saveNotes() {
    if (await save('recipes', { ...recipe, notes: draft.trim() })) editing = false
  }
</script>

<article>
  <h1>{recipe.title}</h1>
  <div class="row muted">
    {#if servingsControl}{@render servingsControl()}{:else}<span>For {servings}</span>{/if}
    {#if /^https?:\/\//.test(recipe.sourceUrl)}<span>· <a href={recipe.sourceUrl} target="_blank" rel="noreferrer">Original recipe</a></span>{/if}
    <span>· <a href={editHref}>Edit</a></span>
  </div>

  <section class="note">
    {#if editing}
      <label><span>Our notes</span><textarea id="notes-{recipe.id}" rows="3" bind:value={draft}></textarea></label>
      <div class="row"><button class="primary" onclick={saveNotes}>Save</button><button onclick={() => (editing = false)}>Cancel</button></div>
    {:else}
      <div class="row between">
        <p class="notes">{recipe.notes || 'No notes yet. Changed something? Write it down for next time.'}</p>
        <button onclick={() => { editing = true; draft = recipe.notes }}>{recipe.notes ? 'Edit note' : 'Add note'}</button>
      </div>
    {/if}
  </section>

  <div class="cook">
    <section>
      <h2>Ingredients</h2>
      <ul>
        {#each recipe.ingredients as raw}
          {const item = $derived(parseIngredient(raw))}
          {#if item.heading}
            <li class="heading">{raw}</li>
          {:else}
            {const hint = $derived(keep?.get(ingredientKey(item.name)))}
            <li>
              <label class="item"><input type="checkbox" /><span>{scaleLine(raw, servings / recipe.servings)}{#if hint}<small>{hint}</small>{/if}</span></label>
            </li>
          {/if}
        {/each}
      </ul>
      {#if !recipe.ingredients.length}<p class="muted">No ingredients saved for this recipe.</p>{/if}
    </section>
    <section>
      <h2>Steps</h2>
      <ol>{#each recipe.steps as step, index}<li class="step"><b style:min-width="{String(recipe.steps.length).length}ch">{index + 1}</b><span>{step}</span></li>{/each}</ol>
      {#if !recipe.steps.length}<p class="muted">No steps saved for this recipe.</p>{/if}
    </section>
  </div>
</article>

<style>
  article { display: grid; gap: 14px; }
  .notes { white-space: pre-line; flex: 1; }
  .note { display: grid; gap: 8px; }
  .cook { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); gap: 36px; margin-top: 10px; }
  .heading { font-weight: 700; padding: 14px 0 4px; }
  .item { display: flex; gap: 12px; padding: 10px 0; border-bottom: 1px solid var(--line); cursor: pointer; }
  .item span { font-weight: 400; margin: 0; }
  .item small { display: block; font-size: 14px; color: var(--tomato); font-weight: 600; }
  .item input:checked + span { opacity: 0.5; text-decoration: line-through; }
  .step { display: flex; gap: 14px; padding: 10px 0; font-size: 18px; }
  .step b { color: var(--link); flex: none; white-space: nowrap; }
  @media (max-width: 680px) { .cook { grid-template-columns: minmax(0, 1fr); gap: 24px; } }
</style>
