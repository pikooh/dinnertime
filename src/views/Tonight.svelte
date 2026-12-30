<script lang="ts">
  import { app, checkFor, linesFor, recipeOf, save } from '../lib/app.svelte'
  import { addDays, dayMonth, today, weekday, weekStart } from '../lib/logic/dates'
  import { ingredientKey, parseIngredient, scaleLine } from '../lib/logic/ingredients'
  import { byDate, leftoverNotes } from '../lib/logic/shopping'
  import type { Recipe } from '../lib/types'
  import Welcome from './Welcome.svelte'

  let date = $state(today())
  const meals = $derived(app.meals.filter((meal) => meal.date === date).sort(byDate))
  const monday = $derived(weekStart(date))
  const lines = $derived(linesFor(monday))
  const atHome = $derived(new Set(lines.filter((line) => checkFor(monday, line.key)?.state === 'have').map((line) => line.key)))

  let editing = $state('')
  let draft = $state('')
  async function saveNotes(recipe: Recipe) {
    if (await save('recipes', { ...recipe, notes: draft.trim() })) editing = ''
  }

  // Keeps the screen on while cooking. The browser drops the lock when the page is hidden, so ask again on return.
  const canWake = 'wakeLock' in navigator
  let awake = $state(false)
  $effect(() => {
    if (!awake) return
    let lock: WakeLockSentinel | undefined
    let stopped = false
    const request = async () => {
      if (document.visibilityState !== 'visible') return
      try {
        lock = await navigator.wakeLock.request('screen')
        if (stopped) lock.release()
      } catch {
        awake = false
      }
    }
    request()
    document.addEventListener('visibilitychange', request)
    return () => {
      stopped = true
      document.removeEventListener('visibilitychange', request)
      lock?.release()
    }
  })
</script>

<div class="row between top">
  <div class="row">
    <button aria-label="Previous day" onclick={() => (date = addDays(date, -1))}>←</button>
    <strong>{date === today() ? 'Today, ' : ''}{weekday(date)} {dayMonth(date)}</strong>
    <button aria-label="Next day" onclick={() => (date = addDays(date, 1))}>→</button>
    {#if date !== today()}<button class="plain" onclick={() => (date = today())}>Today</button>{/if}
  </div>
  {#if canWake && meals.length}
    <label class="row"><input id="awake" type="checkbox" bind:checked={awake} /> Keep screen on</label>
  {/if}
</div>

{#each meals as meal (meal.id)}
  {const recipe = $derived(recipeOf(meal))}
  {const notes = $derived(leftoverNotes(meal.id, lines, atHome))}
  <article>
    <h1>{recipe?.title ?? meal.title}</h1>
    {#if recipe}
      <p class="muted">
        For {meal.servings}
        {#if /^https?:\/\//.test(recipe.sourceUrl)}· <a href={recipe.sourceUrl} target="_blank" rel="noreferrer">Original recipe</a>{/if}
        · <a href="#recipes/{recipe.id}">Edit</a>
      </p>

      <section class="note">
        {#if editing === meal.id}
          <label><span>Our notes</span><textarea id="notes-{meal.id}" rows="3" bind:value={draft}></textarea></label>
          <div class="row"><button class="primary" onclick={() => saveNotes(recipe)}>Save</button><button onclick={() => (editing = '')}>Cancel</button></div>
        {:else}
          <div class="row between">
            <p class="notes">{recipe.notes || 'No notes yet. Changed something? Write it down for next time.'}</p>
            <button onclick={() => { editing = meal.id; draft = recipe.notes }}>{recipe.notes ? 'Edit note' : 'Add note'}</button>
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
                {const keep = $derived(notes.get(ingredientKey(item.name)))}
                <li>
                  <label class="item"><input type="checkbox" /><span>{scaleLine(raw, meal.servings / recipe.servings)}{#if keep}<small>{keep}</small>{/if}</span></label>
                </li>
              {/if}
            {/each}
          </ul>
        </section>
        <section>
          <h2>Steps</h2>
          <ol>{#each recipe.steps as step, index}<li class="step"><b>{index + 1}</b><span>{step}</span></li>{/each}</ol>
          {#if !recipe.steps.length}<p class="muted">No steps saved for this recipe.</p>{/if}
        </section>
      </div>
    {:else if meal.recipeId}
      <p class="muted">This recipe has been deleted.</p>
    {/if}
  </article>
{:else}
  {#if app.recipes.length}
    <div class="empty">
      <h2>Nothing planned</h2>
      <a class="button primary" href="#week" onclick={() => (app.week = monday)}>Plan this week</a>
    </div>
  {:else}
    <Welcome />
  {/if}
{/each}

<style>
  .top { margin-bottom: 24px; }
  article { display: grid; gap: 14px; margin-bottom: 48px; }
  .notes { white-space: pre-line; flex: 1; }
  .note { display: grid; gap: 8px; }
  .cook { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); gap: 36px; margin-top: 10px; }
  .heading { font-weight: 700; padding: 14px 0 4px; }
  .item { display: flex; gap: 12px; padding: 10px 0; border-bottom: 1px solid var(--line); cursor: pointer; }
  .item span { font-weight: 400; margin: 0; }
  .item small { display: block; font-size: 14px; color: var(--tomato); font-weight: 600; }
  .item input:checked + span { opacity: 0.5; text-decoration: line-through; }
  .step { display: flex; gap: 14px; padding: 10px 0; font-size: 18px; }
  .step b { color: var(--link); min-width: 1ch; }
  @media (max-width: 680px) { .cook { grid-template-columns: minmax(0, 1fr); gap: 24px; } }
</style>
