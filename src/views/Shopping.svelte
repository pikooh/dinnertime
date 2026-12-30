<script lang="ts">
  import { app, checkFor, incompleteIn, linesFor, makeCheck, newId, prefFor, remove, save } from '../lib/app.svelte'
  import { shortDay } from '../lib/logic/dates'
  import { formatAmount, parsePack } from '../lib/logic/ingredients'
  import { amountsOf, describeBuy, describeSpare, isCovered, type Line } from '../lib/logic/shopping'
  import WeekPicker from './WeekPicker.svelte'

  const lines = $derived(linesFor(app.week))
  const incomplete = $derived(incompleteIn(app.week))
  const extras = $derived(app.extras.filter((extra) => extra.week === app.week))
  const stateOf = (line: Line) => {
    const check = checkFor(app.week, line.key)
    return isCovered(line, check) ? check!.state : null
  }
  const toBuy = $derived(lines.filter((line) => !line.staple && !stateOf(line)))
  const staples = $derived(lines.filter((line) => line.staple && !stateOf(line)))
  const done = $derived(lines.filter((line) => stateOf(line)))
  const left = $derived(toBuy.length + extras.filter((extra) => !extra.done).length)

  const mark = (line: Line, state: 'bought' | 'have') => save('checks', makeCheck(app.week, line.key, state, amountsOf(line)))
  const unmark = (line: Line) => remove('checks', makeCheck(app.week, line.key, 'have', {}).id)

  let open = $state('')
  let pack = $state('')
  let packError = $state('')
  function toggle(line: Line) {
    open = open === line.key ? '' : line.key
    const saved = prefFor(line.key).pack
    pack = saved ? formatAmount(saved.dim, saved.amount) : ''
    packError = ''
  }
  async function savePack(line: Line) {
    const parsed = parsePack(pack)
    if (pack.trim() && !parsed) return (packError = 'Write an amount, such as 200 g or 6.')
    if (await save('prefs', { ...prefFor(line.key), pack: parsed })) open = ''
  }

  let extraText = $state('')
  async function addExtra(event: SubmitEvent) {
    event.preventDefault()
    const text = extraText.trim()
    if (text && (await save('extras', { id: newId(), week: app.week, text, done: false }))) extraText = ''
  }

  let copied = $state('')
  async function copy() {
    const text = [
      ...toBuy.map((line) => `${describeBuy(line)} ${line.name}`),
      ...extras.filter((extra) => !extra.done).map((extra) => extra.text),
    ].join('\n')
    try {
      await navigator.clipboard.writeText(text)
      copied = 'Copied'
    } catch {
      copied = 'Copying failed'
    }
    setTimeout(() => (copied = ''), 2000)
  }
  const migros = (name: string) => `https://www.migros.ch/de/search?query=${encodeURIComponent(name)}`
</script>

{#snippet row(line: Line)}
  {const state = $derived(stateOf(line))}
  <li>
    <div class="line">
      <input id="buy-{line.key}" type="checkbox" checked={!!state} onchange={() => (state ? unmark(line) : mark(line, line.staple ? 'have' : 'bought'))} />
      <label for="buy-{line.key}" class={{ done: !!state }}>
        <b>{line.name}</b> <strong>{describeBuy(line)}</strong>
        {#if state === 'have'}<small>already at home</small>
        {:else if describeSpare(line) && !state}<small>{describeSpare(line)}</small>{/if}
        <small class="muted">{line.sources.map((source) => `${shortDay(source.date)} ${source.title}: ${source.text}`).join(' · ')}</small>
      </label>
      {#if !state}
        {#if !line.staple}<a class="button" href={migros(line.name)} target="_blank" rel="noreferrer" aria-label="Search {line.name} on migros.ch">Migros</a>{/if}
        <button aria-expanded={open === line.key} aria-label="Options for {line.name}" onclick={() => toggle(line)}>⋯</button>
      {/if}
    </div>
    {#if open === line.key && !state}
      <div class="options">
        {#if !line.staple}<button onclick={() => mark(line, 'have')}>We have it this week</button>{/if}
        <button onclick={() => save('prefs', { ...prefFor(line.key), staple: !line.staple })}>{line.staple ? 'Not always at home' : 'Always at home'}</button>
        <form class="row" onsubmit={(event) => { event.preventDefault(); savePack(line) }}>
          <label for="pack">Sold in packs of</label>
          <input id="pack" placeholder="200 g" bind:value={pack} />
          <button>Save</button>
        </form>
        {#if packError}<p role="alert">{packError}</p>{/if}
      </div>
    {/if}
  </li>
{/snippet}

<div class="stack">
  <h1>{left ? `${left} ${left === 1 ? 'thing' : 'things'} to buy` : 'Nothing left to buy'}</h1>
  <div class="row between">
    <WeekPicker />
    <button onclick={copy} disabled={!left}>{copied || 'Copy list'}</button>
  </div>

  {#if incomplete.length}
    <p class="note" role="alert">Missing from this list, because no ingredients are saved: {incomplete.map((meal) => meal.title).join(', ')}.</p>
  {/if}
  {#if !lines.length && !incomplete.length}
    <div class="empty"><p>No recipes are planned for this week yet.</p><a class="button primary" href="#week">Plan the week</a></div>
  {/if}

  <ul>
    {#each toBuy as line (line.key)}{@render row(line)}{/each}
    {#each extras as extra (extra.id)}
      <li>
        <div class="line">
          <input id="extra-{extra.id}" type="checkbox" checked={extra.done} onchange={() => save('extras', { ...extra, done: !extra.done })} />
          <label for="extra-{extra.id}" class={{ done: extra.done }}><b>{extra.text}</b></label>
          <button aria-label="Remove {extra.text}" onclick={() => remove('extras', extra.id)}>✕</button>
        </div>
      </li>
    {/each}
  </ul>
  <form class="extra" onsubmit={addExtra}>
    <input id="extra-text" aria-label="Add something else" placeholder="Something else, e.g. Kaffee" bind:value={extraText} />
    <button>Add</button>
  </form>

  {#if staples.length}
    <section><h2>Usually at home, quick check</h2><ul>{#each staples as line (line.key)}{@render row(line)}{/each}</ul></section>
  {/if}
  {#if done.length}
    <section><h2>Done</h2><ul>{#each done as line (line.key)}{@render row(line)}{/each}</ul></section>
  {/if}
</div>

<style>
  li { border-bottom: 1px solid var(--line); }
  .line { display: flex; align-items: center; gap: 12px; padding: 10px 0; }
  .line label { flex: 1; cursor: pointer; }
  .line label strong { color: var(--link); margin-left: 6px; }
  small { display: block; font-size: 14px; }
  .done b, .done strong { text-decoration: line-through; opacity: 0.6; }
  .options { background: var(--soft); border-radius: 12px; padding: 12px; margin-bottom: 12px; display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
  .options input { width: 100px; }
  .extra { display: flex; gap: 8px; }
  section { margin-top: 12px; }
</style>
