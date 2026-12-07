<script lang="ts">
  import { onMount } from 'svelte'
  import { library, router } from '../app/services.ts'
  import type { ExampleDungeon } from '../examples/types.ts'
  import PageHeading from '../lib/PageHeading.svelte'

  let examples = $state.raw<readonly ExampleDungeon[]>()
  let failed = $state(false)
  let copying = false

  /**
   * Loads the example dungeons, which are kept in a separate file so the first page load stays small.
   */
  function load(): void {
    failed = false
    import('../examples/exampleData.ts').then(
      (module) => {
        examples = module.EXAMPLE_DUNGEONS
      },
      () => {
        failed = true
      },
    )
  }

  /**
   * Copies an example into the library and opens the copy in the editor.
   *
   * @param example The example to copy.
   */
  async function copy(example: ExampleDungeon): Promise<void> {
    if (copying) return
    copying = true
    const id = await library.addDungeon(example.create(), {
      keepIdIfFree: false,
      markAsCopy: false,
    })
    copying = false
    if (id !== undefined) router.navigate({ name: 'editor', dungeonId: id, roomId: undefined })
  }

  onMount(load)
</script>

<PageHeading>Example dungeons</PageHeading>
<p>Copy an example into your library to read it, change it, or learn from how it is built.</p>

{#if failed}
  <p>The examples could not be loaded. Check your connection and try again.</p>
  <button type="button" class="btn" onclick={load}>Try again</button>
{:else if examples === undefined}
  <p>Loading examples…</p>
{:else}
  <ul class="examples">
    {#each examples as example (example.id)}
      <li class="example">
        <h2>{example.title}</h2>
        <p>{example.summary}</p>
        <p class="credit">{example.credit}</p>
        <button
          type="button"
          class="btn btn-primary"
          aria-label="Copy to my library: {example.title}"
          onclick={() => void copy(example)}
        >
          Copy to my library
        </button>
      </li>
    {/each}
  </ul>
{/if}

<style>
  .examples {
    list-style: none;
    margin: var(--space-4) 0 0;
    padding: 0;
    display: grid;
    gap: var(--space-4);
    max-width: 44rem;
  }

  .example {
    background: var(--color-surface-raised);
    border: var(--border-width) solid var(--color-border);
    padding: var(--space-4);
  }

  .example h2 {
    margin-top: 0;
  }

  .credit {
    color: var(--color-text-muted);
  }
</style>
