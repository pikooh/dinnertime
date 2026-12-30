<script lang="ts">
  import { app } from '../lib/app.svelte'
  import KeepAwake from './KeepAwake.svelte'
  import RecipeCook from './RecipeCook.svelte'

  /** One recipe for cooking, without a planned day. */
  let { id }: { id: string } = $props()
  const recipe = $derived(app.recipes.find((item) => item.id === id))
  /** Only for this visit. Nothing is saved. */
  let chosen = $state<number | null>(null)
  const servings = $derived(chosen ?? recipe?.servings ?? 2)
</script>

{#if recipe}
  <div class="row between top"><a href="#recipes">← All recipes</a><KeepAwake /></div>
  <RecipeCook {recipe} {servings} editHref="#recipes/{id}/edit">
    {#snippet servingsControl()}
      <span class="row servings">
        <button aria-label="Fewer servings" disabled={servings <= 1} onclick={() => (chosen = servings - 1)}>−</button>
        <span>for {servings}</span>
        <button aria-label="More servings" onclick={() => (chosen = servings + 1)}>+</button>
      </span>
    {/snippet}
  </RecipeCook>
{:else}
  <div class="empty"><h2>Recipe not found</h2><a href="#recipes">All recipes</a></div>
{/if}

<style>
  .top { margin-bottom: 24px; }
  .servings { gap: 4px; }
  .servings button { width: 44px; padding: 0; }
</style>
