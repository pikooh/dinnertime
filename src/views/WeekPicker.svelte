<script lang="ts">
  import { app } from '../lib/app.svelte'
  import { addDays, dayMonth, today, weekStart } from '../lib/logic/dates'

  const current = $derived(weekStart(today()))
</script>

<div class="row">
  <button aria-label="Previous week" onclick={() => (app.week = addDays(app.week, -7))}>←</button>
  <strong>{dayMonth(app.week)} – {dayMonth(addDays(app.week, 6))}</strong>
  <button aria-label="Next week" onclick={() => (app.week = addDays(app.week, 7))}>→</button>
  {#if app.week !== current}<button class="plain" onclick={() => (app.week = current)}>This week</button>{/if}
</div>
