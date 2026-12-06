<script lang="ts">
  import type { Snippet } from 'svelte'

  let { children }: { children: Snippet } = $props()
</script>

<!-- tabindex="-1" lets the heading take focus when the page changes, without joining the tab order. -->
<h1 tabindex="-1">{@render children()}</h1>
