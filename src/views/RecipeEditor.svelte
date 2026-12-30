<script lang="ts">
  import { app, newId, remove, save } from '../lib/app.svelte'
  import { today } from '../lib/logic/dates'
  import { importText } from '../lib/logic/importText'
  import { formatAmount, parseIngredient } from '../lib/logic/ingredients'
  import type { Recipe } from '../lib/types'
  import ConfirmButton from './ConfirmButton.svelte'

  /** `back` is the page to return to after saving or cancelling. */
  let { id, back }: { id: string; back: string } = $props()
  const isNew = $derived(id === 'new')

  let title = $state('')
  let servings = $state(2)
  let sourceUrl = $state('')
  let ingredients = $state('')
  let steps = $state('')
  let notes = $state('')
  let pasted = $state('')
  let problem = $state('')
  let filled = $state(false)
  let startedEmpty = $state(false)

  // Fill the form once, when the recipe has arrived. Later changes must not overwrite what is being typed.
  $effect.pre(() => {
    if (filled) return
    const recipe = app.recipes.find((item) => item.id === id)
    if (!recipe) return
    ;({ title, servings, sourceUrl, notes } = recipe)
    ingredients = recipe.ingredients.join('\n')
    steps = recipe.steps.join('\n')
    startedEmpty = !recipe.ingredients.length
    filled = true
  })

  const toLines = (text: string) => text.split('\n').map((line) => line.trim()).filter(Boolean)
  const parsed = $derived(toLines(ingredients).map(parseIngredient))
  const upcoming = $derived(app.meals.filter((meal) => meal.recipeId === id && meal.date >= today()).length)

  function usePasted() {
    const draft = importText(pasted)
    title = isNew ? draft.title || title : title
    servings = draft.servings ?? servings
    sourceUrl = sourceUrl || draft.sourceUrl
    ingredients = draft.ingredients.join('\n')
    steps = draft.steps.join('\n')
    pasted = ''
  }

  async function submit(event: SubmitEvent) {
    event.preventDefault()
    problem = ''
    if (!title.trim()) return (problem = 'Give the recipe a name.')
    if (!(servings > 0)) return (problem = 'Servings must be at least 1.')
    if (sourceUrl.trim() && !/^https?:\/\//.test(sourceUrl.trim())) return (problem = 'The link should start with https://')
    const recipe: Recipe = {
      id: isNew ? newId() : id,
      title: title.trim(),
      servings,
      sourceUrl: sourceUrl.trim(),
      ingredients: toLines(ingredients),
      steps: toLines(steps),
      notes: notes.trim(),
    }
    if (await save('recipes', recipe)) location.hash = isNew ? `recipes/${recipe.id}` : back
  }
</script>

{#if !isNew && !filled}
  <div class="empty"><h2>Recipe not found</h2><a href="#recipes">All recipes</a></div>
{:else}
  <form class="stack" onsubmit={submit}>
    <a href="#{back}">← {isNew ? 'All recipes' : 'Back'}</a>
    <h1>{isNew ? 'New recipe' : title || 'Untitled'}</h1>

    {#if isNew || startedEmpty}
      <section class="empty">
        <label for="pasted"><span>Paste a whole recipe</span>Copy the text from a website or document. You can fix the result below before saving.</label>
        <textarea id="pasted" rows="5" bind:value={pasted}></textarea>
        <button type="button" disabled={!pasted.trim()} onclick={usePasted}>Sort into the form</button>
      </section>
    {/if}

    <div class="head">
      <label><span>Name</span><input id="title" bind:value={title} /></label>
      <label><span>Servings</span><input id="servings" type="number" min="1" step="1" bind:value={servings} /></label>
    </div>
    <label><span>Link to the original</span><input id="source" type="url" placeholder="https://" bind:value={sourceUrl} /></label>
    {#if /^https?:\/\//.test(sourceUrl)}<a href={sourceUrl} target="_blank" rel="noreferrer">Open the original</a>{/if}
    <label><span>Our notes</span><textarea id="notes" rows="2" placeholder="Less salt, 10 minutes longer" bind:value={notes}></textarea></label>

    <div class="columns">
      <label><span>Ingredients, one per line</span><textarea id="ingredients" rows="12" placeholder={'½ Gurke\n200 g Feta\nSalz'} bind:value={ingredients}></textarea></label>
      <div>
        <p class="label">How the shopping list reads them</p>
        <ul class="small">
          {#each parsed as item}
            <li class={{ muted: item.heading }}>{item.heading ? `${item.name} (heading)` : item.name || '?'}{#if !item.heading}<b>{item.amount === null ? 'some' : formatAmount(item.dim, item.amount)}</b>{/if}</li>
          {:else}<li class="muted">Type an ingredient to check it here.</li>{/each}
        </ul>
      </div>
    </div>
    <label><span>Steps, one per line</span><textarea id="steps" rows="8" bind:value={steps}></textarea></label>

    {#if problem}<p class="note" role="alert">{problem}</p>{/if}
    <div class="row between">
      <div class="row"><button class="primary">Save recipe</button><a class="button" href="#{back}">Cancel</a></div>
      {#if !isNew}
        <ConfirmButton
          label="Delete recipe"
          confirm={upcoming ? `Delete, though planned ${upcoming}×` : 'Yes, delete it'}
          onconfirm={async () => { await remove('recipes', id); location.hash = 'recipes' }}
        />
      {/if}
    </div>
  </form>
{/if}

<style>
  .head { display: grid; grid-template-columns: minmax(0, 1fr) 110px; gap: 16px; }
  .columns { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 24px; }
  .label { font-weight: 650; margin-bottom: 4px; }
  .columns li { display: flex; justify-content: space-between; gap: 12px; padding: 5px 0; border-bottom: 1px solid var(--line); }
  @media (max-width: 600px) { .columns { grid-template-columns: minmax(0, 1fr); } }
</style>
