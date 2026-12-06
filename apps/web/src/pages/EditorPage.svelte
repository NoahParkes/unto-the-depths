<script lang="ts">
  import PageHeading from '../lib/PageHeading.svelte'
  import type { Route } from '../router/routes.ts'

  let { route }: { route: Extract<Route, { name: 'editor' }> } = $props()
</script>

<PageHeading>Editor</PageHeading>
<p>The dungeon editor will appear here.</p>
<dl>
  <dt>Dungeon</dt>
  <dd>{route.dungeonId}</dd>
  {#if route.roomId !== undefined}
    <dt>Room</dt>
    <dd>{route.roomId}</dd>
  {/if}
</dl>
