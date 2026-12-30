<script lang="ts">
  import { app, checkFor, linesFor, recipeOf } from '../lib/app.svelte'
  import { addDays, dayMonth, today, weekday, weekStart } from '../lib/logic/dates'
  import { byDate, leftoverNotes } from '../lib/logic/shopping'
  import KeepAwake from './KeepAwake.svelte'
  import RecipeCook from './RecipeCook.svelte'
  import Welcome from './Welcome.svelte'

  let { date }: { date: string } = $props()
  const meals = $derived(app.meals.filter((meal) => meal.date === date).sort(byDate))
  const monday = $derived(weekStart(date))
  const lines = $derived(linesFor(monday))
  const atHome = $derived(new Set(lines.filter((line) => checkFor(monday, line.key)?.state === 'have').map((line) => line.key)))

  const show = (day: string) => (location.hash = day === today() ? 'tonight' : day)
</script>

<div class="row between top">
  <div class="row">
    <button aria-label="Previous day" onclick={() => show(addDays(date, -1))}>←</button>
    <strong>{date === today() ? 'Today, ' : ''}{weekday(date)} {dayMonth(date)}</strong>
    <button aria-label="Next day" onclick={() => show(addDays(date, 1))}>→</button>
    {#if date !== today()}<button class="plain" onclick={() => show(today())}>Today</button>{/if}
  </div>
  {#if meals.length}<KeepAwake />{/if}
</div>

{#each meals as meal (meal.id)}
  {const recipe = $derived(recipeOf(meal))}
  <div class="meal">
    {#if recipe}
      <RecipeCook {recipe} servings={meal.servings} keep={leftoverNotes(meal.id, lines, atHome)} editHref="#recipes/{recipe.id}/edit/{date}" />
    {:else}
      <h1>{meal.title}</h1>
      {#if meal.recipeId}<p class="muted">This recipe has been deleted.</p>{/if}
    {/if}
  </div>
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
  .meal { display: grid; gap: 14px; margin-bottom: 48px; }
</style>
