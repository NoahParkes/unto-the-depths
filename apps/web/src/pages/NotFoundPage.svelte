<script lang="ts">
  import PageHeading from '../lib/PageHeading.svelte'
  import { routeToHash } from '../router/routes.ts'

  let { path }: { path: string } = $props()
</script>

<PageHeading>Page not found</PageHeading>
<p>There is no page at <code>/{path}</code>.</p>
<p><a href={routeToHash({ name: 'library' })}>Back to the library</a></p>
