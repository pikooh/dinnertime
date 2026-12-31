<script lang="ts">
  import { app, newId, recipeOf, remove, save } from '../lib/app.svelte'
  import { dayMonth, shortDay, today, weekday, weekDays } from '../lib/logic/dates'
  import { byDate } from '../lib/logic/shopping'
  import type { Recipe } from '../lib/types'
  import CalendarSync from './CalendarSync.svelte'
  import WeekPicker from './WeekPicker.svelte'
  import Welcome from './Welcome.svelte'

  const days = $derived(weekDays(app.week))
  let adding = $state('')
  let search = $state('')
  const found = $derived(
    app.recipes
      .filter((recipe) => recipe.title.toLowerCase().includes(search.trim().toLowerCase()))
      .sort((a, b) => a.title.localeCompare(b.title, 'de')),
  )

  async function add(recipe: Recipe | null) {
    const title = recipe?.title ?? search.trim()
    if (!title) return
    const ok = await save('meals', { id: newId(), date: adding, recipeId: recipe?.id ?? null, title, servings: recipe?.servings ?? 2 })
    if (ok) adding = ''
  }
  const focus = (node: HTMLElement) => node.focus()
</script>

<div class="stack">
  <h1>Week plan</h1>
  <WeekPicker />
  {#if !app.recipes.length}<Welcome />{/if}

  <div>
    {#each days as day (day)}
      <section class={{ today: day === today() }}>
        <h2>{weekday(day)}<small>{dayMonth(day)}</small></h2>
        <div class="meals">
          {#each app.meals.filter((meal) => meal.date === day).sort(byDate) as meal (meal.id)}
            <div class="meal">
              <b>
                {#if recipeOf(meal)}<a href="#recipes/{app.slugs.get(meal.recipeId!)}">{recipeOf(meal)?.title}</a>{:else}{meal.title}{/if}
              </b>
              <div class="row">
                {#if meal.recipeId}
                  <span class="row servings">
                    <button aria-label="Fewer servings" disabled={meal.servings <= 1} onclick={() => save('meals', { ...meal, servings: meal.servings - 1 })}>−</button>
                    <span>for {meal.servings}</span>
                    <button aria-label="More servings" onclick={() => save('meals', { ...meal, servings: meal.servings + 1 })}>+</button>
                  </span>
                {/if}
                <select aria-label="Move to another day" value={meal.date} onchange={(event) => save('meals', { ...meal, date: event.currentTarget.value })}>
                  {#each days as option}<option value={option}>{shortDay(option)}</option>{/each}
                </select>
                <button class="plain danger" onclick={() => remove('meals', meal.id)}>Remove</button>
              </div>
            </div>
          {/each}

          {#if adding === day}
            <div class="picker">
              <input id="meal-search" aria-label="Search recipes or type anything" placeholder="Search recipes, or type “Eating out”" bind:value={search} {@attach focus} onkeydown={(event) => event.key === 'Escape' && (adding = '')} />
              <ul>
                {#each found as recipe (recipe.id)}<li><button onclick={() => add(recipe)}>{recipe.title}</button></li>{/each}
                {#if search.trim()}<li><button onclick={() => add(null)}>Just write “{search.trim()}”</button></li>{/if}
              </ul>
              <button class="plain" onclick={() => (adding = '')}>Cancel</button>
            </div>
          {:else}
            <button class="plain add" onclick={() => { adding = day; search = '' }}>+ Add meal</button>
          {/if}
        </div>
      </section>
    {/each}
  </div>
  <CalendarSync />
</div>

<style>
  section { display: grid; grid-template-columns: 140px minmax(0, 1fr); gap: 16px; padding: 14px 12px; border-bottom: 1px solid var(--line); }
  .today { background: var(--soft); border-radius: 14px; border-color: transparent; }
  h2 small { display: block; font-size: 14px; font-weight: 400; color: var(--muted); }
  .meals { display: grid; gap: 8px; justify-items: start; }
  .meal { width: 100%; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 6px 16px; }
  .servings { gap: 4px; }
  .servings button { width: 44px; padding: 0; }
  select { width: auto; }
  .add { margin-left: -8px; }
  .picker { width: 100%; display: grid; gap: 8px; }
  .picker ul { max-height: 320px; overflow-y: auto; display: grid; gap: 4px; }
  .picker li button { width: 100%; justify-content: start; text-align: left; }
  @media (max-width: 600px) { section { grid-template-columns: minmax(0, 1fr); gap: 6px; } h2 small { display: inline; margin-left: 8px; } }
</style>
