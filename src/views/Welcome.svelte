<script lang="ts">
  import { loadSamples } from '../lib/samples'
</script>

<div class="empty">
  <h2>No recipes yet</h2>
  <p>Add your first one, or load four sample recipes and a planned week to look around. You can remove the samples again on the Recipes page.</p>
  <div class="row">
    <a class="button primary" href="#recipes/new">Add a recipe</a>
    <button onclick={loadSamples}>Load samples</button>
  </div>
</div>
