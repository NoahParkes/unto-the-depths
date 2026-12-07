<script lang="ts">
  import { getRoomNumber } from '@utd/core'
  import type { EditorSession } from '../editor/editorSession.ts'
  import { saveStatusText } from '../editor/saveStatusText.ts'
  import { describeRooms } from '../library/labels.ts'
  import DungeonMap from './DungeonMap.svelte'
  import RoomPanel from './RoomPanel.svelte'
  import DungeonDetails from './DungeonDetails.svelte'
  import { commands, notices } from '../app/services.ts'
  import { describeError } from '../library/errors.ts'
  import { routeToHash } from '../router/routes.ts'

  let { session }: { session: EditorSession } = $props()

  let version = $state(0)
  const editor = $derived.by(() => {
    void version
    return session.state()
  })
  const selectedNumber = $derived(getRoomNumber(editor.dungeon, editor.selectedRoomId))
  const canDelete = $derived(editor.dungeon.roomOrder.length > 1)

  $effect(() =>
    session.subscribe(() => {
      version += 1
    }),
  )

  $effect(() => {
    const removers = [
      commands.register({
        id: 'editor.undo',
        group: 'Editor',
        label: 'Undo',
        shortcut: 'Mod+Z',
        isEnabled: () => session.state().canUndo,
        run: () => session.undo(),
      }),
      commands.register({
        id: 'editor.redo',
        group: 'Editor',
        label: 'Redo',
        shortcut: 'Mod+Shift+Z',
        isEnabled: () => session.state().canRedo,
        run: () => session.redo(),
      }),
      commands.register({
        id: 'editor.delete-room',
        group: 'Editor',
        label: 'Delete the selected room',
        isEnabled: () => session.state().dungeon.roomOrder.length > 1,
        run: () => session.deleteSelectedRoom(),
      }),
    ]
    return () => {
      for (const remove of removers) remove()
    }
  })

  // Saving is on a timer, so make sure nothing is lost when the page is hidden or closed.
  $effect(() => {
    const onHide = (): void => {
      if (document.visibilityState === 'hidden') void session.flush()
    }
    const onPageHide = (): void => void session.flush()
    document.addEventListener('visibilitychange', onHide)
    window.addEventListener('pagehide', onPageHide)
    return () => {
      document.removeEventListener('visibilitychange', onHide)
      window.removeEventListener('pagehide', onPageHide)
    }
  })

  /**
   * Saves the dungeon as a file. The code that does this is loaded when it is first needed, so it
   * costs nothing until someone exports.
   *
   * @param kind `bundle` for a .zip bundle, or `markdown` for a .md file.
   */
  async function exportAs(kind: 'bundle' | 'markdown'): Promise<void> {
    try {
      const actions = await import('../export/actions.ts')
      const dungeon = session.state().dungeon
      const name =
        kind === 'bundle'
          ? actions.exportDungeonBundle(dungeon)
          : actions.exportDungeonMarkdown(dungeon)
      notices.show({ kind: 'success', message: `Exported ${name}.`, timeoutMs: 8000 })
    } catch (error) {
      notices.show({ kind: 'error', message: `Could not export. ${describeError(error)}` })
    }
  }
</script>

<p>
  {describeRooms(editor.dungeon.roomOrder.length)}, hostility tier {editor.dungeon.hostilityTier}.
</p>

<div class="toolbar">
  <div class="actions" role="group" aria-label="Edit">
    <button
      type="button"
      class="btn"
      aria-disabled={!editor.canUndo}
      onclick={() => session.undo()}
    >
      Undo{#if editor.undoLabel}<span class="visually-hidden">: {editor.undoLabel}</span>{/if}
    </button>
    <button
      type="button"
      class="btn"
      aria-disabled={!editor.canRedo}
      onclick={() => session.redo()}
    >
      Redo{#if editor.redoLabel}<span class="visually-hidden">: {editor.redoLabel}</span>{/if}
    </button>
    <button
      type="button"
      class="btn btn-danger"
      aria-disabled={!canDelete}
      onclick={() => session.deleteSelectedRoom()}
    >
      Delete room<span class="visually-hidden"> {selectedNumber}</span>
    </button>
  </div>
  <p class="save">{saveStatusText(editor.save)}</p>
</div>

<div class="exports" role="group" aria-label="Export">
  <button type="button" class="btn" onclick={() => void exportAs('bundle')}>
    Export as bundle (.zip)
  </button>
  <button type="button" class="btn" onclick={() => void exportAs('markdown')}>
    Export as Markdown (.md)
  </button>
  <a class="btn" href={routeToHash({ name: 'print', dungeonId: editor.dungeon.id })}>Print view</a>
</div>

{#if editor.save.kind === 'conflict'}
  <section class="problem" aria-labelledby="conflict-heading">
    <h2 id="conflict-heading">This dungeon was changed somewhere else</h2>
    <p>
      Another tab or window saved a different version. Choose which one to keep. Your changes are
      still here until you decide.
    </p>
    <div class="actions">
      <button type="button" class="btn btn-primary" onclick={() => void session.keepMine()}>
        Keep my changes
      </button>
      <button type="button" class="btn" onclick={() => void session.reloadStored()}>
        Load the saved version
      </button>
    </div>
  </section>
{:else if editor.save.kind === 'error'}
  <section class="problem" aria-labelledby="error-heading">
    <h2 id="error-heading">Your changes could not be saved</h2>
    <p>{editor.save.message}</p>
    {#if editor.save.retryable}
      <button type="button" class="btn" onclick={() => void session.retry()}>Try again</button>
    {/if}
  </section>
{/if}

<DungeonDetails {session} {editor} />
<div class="workspace">
  <div class="map-column">
    <h2>Map</h2>
    <DungeonMap {session} {editor} />
  </div>
  <RoomPanel {session} {editor} />
</div>

<style>
  .toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
    margin-block: var(--space-4);
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
  }

  .save {
    margin: 0;
    font-weight: bold;
  }

  .problem {
    border: var(--border-width-strong) solid var(--color-warning);
    padding: var(--space-4);
    margin-bottom: var(--space-4);
    max-width: 40rem;
  }

  .workspace {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-5);
    align-items: start;
  }

  @media (min-width: 64rem) {
    .workspace {
      grid-template-columns: minmax(0, 1fr) minmax(22rem, 30rem);
    }
  }

  .exports {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
    margin-bottom: var(--space-4);
  }

  .exports a.btn {
    text-decoration: none;
  }
</style>
