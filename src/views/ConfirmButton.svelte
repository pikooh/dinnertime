<script lang="ts">
  let { label, confirm, onconfirm }: { label: string; confirm: string; onconfirm: () => void } = $props()
  let asking = $state(false)
</script>

{#if asking}
  <span class="row">
    <button class="danger" onclick={() => { asking = false; onconfirm() }}>{confirm}</button>
    <button onclick={() => (asking = false)}>Cancel</button>
  </span>
{:else}
  <button class="plain danger" onclick={() => (asking = true)}>{label}</button>
{/if}
