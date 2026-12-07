<script lang="ts">
  import { untrack } from 'svelte'
  import { libraryStore } from '../app/services.ts'
  import { openDungeon, type OpenResult } from '../editor/openDungeon.ts'
  import DungeonDocument from '../lib/DungeonDocument.svelte'
  import PageHeading from '../lib/PageHeading.svelte'
  import { dungeonLabel } from '../library/labels.ts'
  import { routeToHash, type Route } from '../router/routes.ts'

  let { route }: { route: Extract<Route, { name: 'print' }> } = $props()

  let result = $state<OpenResult>()
  let loads = 0

  const heading = $derived.by(() => {
    if (result === undefined) return 'Print view'
    switch (result.kind) {
      case 'ready':
      case 'trashed':
        return dungeonLabel(result.record.dungeon)
      case 'not-found':
        return 'Dungeon not found'
      case 'failed':
        return 'The dungeon could not be opened'
    }
  })
  const editorHref = $derived(
    routeToHash({ name: 'editor', dungeonId: route.dungeonId, roomId: undefined }),
  )

  /**
   * Reads the dungeon, unless the page has moved on in the meantime.
   *
   * @param id The dungeon's ID.
   */
  async function load(id: string): Promise<void> {
    const mine = ++loads
    result = undefined
    const outcome = await openDungeon(libraryStore, id)
    if (mine === loads) result = outcome
  }

  $effect(() => {
    const id = route.dungeonId
    untrack(() => {
      void load(id)
    })
    return () => {
      loads += 1
    }
  })
</script>

<PageHeading>{heading}</PageHeading>

{#if result === undefined}
  <p>Opening the dungeon…</p>
{:else if result.kind === 'ready' || result.kind === 'trashed'}
  <div class="actions no-print">
    <button type="button" class="btn btn-primary" onclick={() => window.print()}>Print</button>
    <a href={editorHref}>Back to the editor</a>
  </div>
  <p class="no-print note">
    To save a PDF, choose Print and then pick “Save as PDF” as the printer.
  </p>
  <DungeonDocument dungeon={result.record.dungeon} />
{:else if result.kind === 'not-found'}
  <p>There is no dungeon at this address.</p>
  <p><a href={routeToHash({ name: 'library' })}>Back to the library</a></p>
{:else}
  <p>{result.message}</p>
  <p><a href={routeToHash({ name: 'library' })}>Back to the library</a></p>
{/if}

<style>
  .actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-4);
    margin-block: var(--space-3);
  }

  .note {
    color: var(--color-text-muted);
  }

  @media print {
    .no-print {
      display: none;
    }
  }
</style>
