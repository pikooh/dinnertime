<script lang="ts">
  import { app, CALENDAR_KEY, recipeOf } from '../lib/app.svelte'
  import { addDays, dayMonth } from '../lib/logic/dates'
  import { calendar } from '../lib/services'
  import type { CalendarEntry, CalendarInfo } from '../lib/services/calendar'

  /** Remembered on this device only, until signing out. */
  function remembered(): CalendarInfo | null {
    try {
      return JSON.parse(localStorage.getItem(CALENDAR_KEY) ?? 'null')
    } catch {
      return null
    }
  }

  let chosen = $state.raw(remembered())
  let choices = $state.raw<CalendarInfo[]>([])
  let choice = $state('')
  let busy = $state(false)
  let message = $state('')
  let failed = $state(false)

  $effect(() => {
    void app.week
    message = ''
  })

  const page = () => location.origin + location.pathname
  function entries(from: string, to: string): CalendarEntry[] {
    return app.meals
      .filter((meal) => meal.date >= from && meal.date <= to)
      .map((meal) => {
        const recipe = recipeOf(meal)
        return {
          id: meal.id,
          date: meal.date,
          title: recipe?.title ?? meal.title,
          description: recipe ? `For ${meal.servings}\n${page()}#${meal.date}` : '',
        }
      })
  }

  async function run(task: () => Promise<void>) {
    busy = true
    failed = false
    message = ''
    try {
      await task()
    } catch (error) {
      failed = true
      message = error instanceof Error ? error.message : String(error)
    } finally {
      busy = false
    }
  }

  async function sync(target: CalendarInfo) {
    const from = app.week
    const to = addDays(from, 6)
    await calendar.sync(target.id, from, to, entries(from, to))
    if (app.week === from) message = `“${target.name}” now matches ${dayMonth(from)} to ${dayMonth(to)}.`
  }

  const start = (change: boolean) =>
    run(async () => {
      // First thing after the click, so the browser lets the Google window open.
      const list = await calendar.connect()
      if (!list) return
      const known = list.find((item) => item.id === chosen?.id)
      if (known && !change) return sync(known)
      if (!list.length) throw new Error('No calendar found that you can write to.')
      choices = list
      choice = (known ?? list.find((item) => /men[uü]|meal|dinner|essen/i.test(item.name)) ?? list[0]).id
    })

  const confirm = () =>
    run(async () => {
      const target = choices.find((item) => item.id === choice)
      if (!target) return
      await sync(target)
      localStorage.setItem(CALENDAR_KEY, JSON.stringify(target))
      chosen = target
      choices = []
    })
</script>

<section class="stack">
  {#if choices.length}
    <form class="row" onsubmit={(event) => { event.preventDefault(); confirm() }}>
      <label for="calendar">Add to</label>
      <select id="calendar" bind:value={choice}>
        {#each choices as item (item.id)}<option value={item.id}>{item.name}</option>{/each}
      </select>
      <button class="primary" disabled={busy}>{busy ? 'Adding…' : 'Add week'}</button>
      <button type="button" class="plain" disabled={busy} onclick={() => (choices = [])}>Cancel</button>
    </form>
  {:else}
    <div class="row">
      <button disabled={busy} onclick={() => start(false)}>{busy ? 'Working…' : 'Add week to calendar'}</button>
      {#if chosen}<button class="plain" disabled={busy} onclick={() => start(true)}>Change calendar</button>{/if}
    </div>
  {/if}
  <p class="muted" role={failed ? 'alert' : 'status'}>
    {message || 'Changed the plan? Press it again to update the calendar.'}
  </p>
</section>

<style>
  select { width: auto; max-width: 100%; }
</style>
