<script lang="ts">
  import { CURRENT_SCHEMA_VERSION } from '@utd/core'
  import TokenGallery from './lib/TokenGallery.svelte'

  const title = 'Unto the Depths'
</script>

<main>
  <h1>{title}</h1>
  <p>Under construction.</p>
  <p>Document schema version: {CURRENT_SCHEMA_VERSION}</p>
  <TokenGallery />
</main>

<style>
  main {
    padding: var(--space-5);
  }
</style>
