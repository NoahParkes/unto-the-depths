<script lang="ts">
  import { CURRENT_SCHEMA_VERSION } from '@utd/core'
  import PageHeading from '../lib/PageHeading.svelte'
  import ShellDemo from '../lib/ShellDemo.svelte'
  import TokenGallery from '../lib/TokenGallery.svelte'
</script>

<PageHeading>Design preview</PageHeading>
<p>A development aid for the design tokens and the parts every screen shares.</p>
<p>Document schema version: {CURRENT_SCHEMA_VERSION}</p>
<TokenGallery />
<ShellDemo />
