<script lang="ts">
  import type { DungeonSummary } from '@utd/core'
  import { onMount, tick } from 'svelte'
  import { library, router } from '../app/services.ts'
  import { libraryState } from '../app/state.svelte.ts'
  import ModalDialog from '../lib/ModalDialog.svelte'
  import PageHeading from '../lib/PageHeading.svelte'
  import { describeRooms, dungeonLabel, formatTimestamp } from '../library/labels.ts'
  import { routeToHash } from '../router/routes.ts'

  let renameTarget = $state<DungeonSummary>()
  let renameTitle = $state('')
  let deleteTarget = $state<DungeonSummary>()
  let trashOpen = $state(false)
  let dungeonsHeading = $state<HTMLElement>()
  let trashSummary = $state<HTMLElement>()

  const current = $derived(libraryState.current)
  const deleteLabel = $derived(deleteTarget === undefined ? '' : dungeonLabel(deleteTarget))

  onMount(() => {
    void library.refresh()
  })

  /**
   * Creates a dungeon and opens it in the editor.
   */
  async function createAndOpen(): Promise<void> {
    const id = await library.create()
    if (id !== undefined) router.navigate({ name: 'editor', dungeonId: id, roomId: undefined })
  }

  /**
   * Opens the rename dialog for a dungeon.
   *
   * @param summary The dungeon to rename.
   */
  function startRename(summary: DungeonSummary): void {
    renameTitle = summary.title
    renameTarget = summary
  }

  /**
   * Saves the new title and closes the rename dialog.
   *
   * @param event The submission of the rename form.
   */
  async function submitRename(event: SubmitEvent): Promise<void> {
    event.preventDefault()
    const target = renameTarget
    if (target === undefined) return
    await library.rename(target.id, renameTitle)
    renameTarget = undefined
  }

  /**
   * Moves a dungeon to the trash, then puts focus on the list heading, because the row that had it
   * is gone.
   *
   * @param summary The dungeon to move.
   */
  async function moveToTrash(summary: DungeonSummary): Promise<void> {
    await library.trash(summary.id)
    await tick()
    dungeonsHeading?.focus()
  }

  /**
   * Takes a dungeon out of the trash, then puts focus on the trash heading, because the row that
   * had it is gone.
   *
   * @param summary The dungeon to restore.
   */
  async function restoreFromTrash(summary: DungeonSummary): Promise<void> {
    await library.restore(summary.id)
    await tick()
    trashSummary?.focus()
  }

  /**
   * Deletes the dungeon the confirmation dialog is about, then puts focus on the trash heading.
   */
  async function confirmDelete(): Promise<void> {
    const target = deleteTarget
    deleteTarget = undefined
    if (target === undefined) return
    await library.removeForever(target.id)
    await tick()
    trashSummary?.focus()
  }
</script>

<PageHeading>Library</PageHeading>

{#if current.status === 'failed'}
  <section class="problem" aria-labelledby="problem-heading">
    <h2 id="problem-heading">The library could not be opened</h2>
    <p>{current.failure}</p>
    <p>
      Your browser may be blocking storage, which can happen in some private windows. Nothing has
      been lost.
    </p>
    <button type="button" class="btn" onclick={() => void library.refresh()}>Try again</button>
  </section>
{:else}
  <div class="toolbar">
    <button type="button" class="btn btn-primary" onclick={() => void createAndOpen()}>
      New dungeon
    </button>
  </div>

  <h2 id="dungeons-heading" tabindex="-1" bind:this={dungeonsHeading}>Your dungeons</h2>
  {#if current.status === 'loading'}
    <p>Loading your dungeons…</p>
  {:else if current.active.length === 0}
    <p>You have no dungeons yet. Choose “New dungeon” to start one.</p>
  {:else}
    <ul class="dungeons">
      {#each current.active as summary (summary.id)}
        {@const label = dungeonLabel(summary)}
        <li class="dungeon">
          <h3>
            <a href={routeToHash({ name: 'editor', dungeonId: summary.id, roomId: undefined })}>
              {label}
            </a>
          </h3>
          <p class="meta">
            {describeRooms(summary.roomCount)}, hostility tier {summary.hostilityTier}, updated
            <time datetime={new Date(summary.updatedAt).toISOString()}>
              {formatTimestamp(summary.updatedAt)}
            </time>
          </p>
          <div class="actions">
            <button
              type="button"
              class="btn"
              aria-label={`Rename: ${label}`}
              onclick={() => startRename(summary)}
            >
              Rename
            </button>
            <button
              type="button"
              class="btn"
              aria-label={`Duplicate: ${label}`}
              onclick={() => void library.duplicate(summary.id)}
            >
              Duplicate
            </button>
            <button
              type="button"
              class="btn"
              aria-label={`Move to trash: ${label}`}
              onclick={() => void moveToTrash(summary)}
            >
              Move to trash
            </button>
          </div>
        </li>
      {/each}
    </ul>
  {/if}

  <details class="trash" bind:open={trashOpen}>
    <summary bind:this={trashSummary}>
      {current.status === 'ready' ? `Trash (${current.trashed.length})` : 'Trash'}
    </summary>
    {#if current.trashed.length === 0}
      <p>The trash is empty.</p>
    {:else}
      <ul class="dungeons">
        {#each current.trashed as summary (summary.id)}
          {@const label = dungeonLabel(summary)}
          <li class="dungeon">
            <p class="title">{label}</p>
            <p class="meta">
              {describeRooms(summary.roomCount)}, moved to the trash
              <time datetime={new Date(summary.trashedAt ?? summary.updatedAt).toISOString()}>
                {formatTimestamp(summary.trashedAt ?? summary.updatedAt)}
              </time>
            </p>
            <div class="actions">
              <button
                type="button"
                class="btn"
                aria-label={`Restore: ${label}`}
                onclick={() => void restoreFromTrash(summary)}
              >
                Restore
              </button>
              <button
                type="button"
                class="btn btn-danger"
                aria-label={`Delete permanently: ${label}`}
                onclick={() => (deleteTarget = summary)}
              >
                Delete permanently
              </button>
            </div>
          </li>
        {/each}
      </ul>
    {/if}
  </details>
{/if}

<ModalDialog
  open={renameTarget !== undefined}
  labelledBy="rename-heading"
  onclose={() => (renameTarget = undefined)}
>
  <form onsubmit={submitRename}>
    <h2 id="rename-heading">Rename dungeon</h2>
    <p>
      <label for="rename-input">Title</label>
      <input id="rename-input" type="text" bind:value={renameTitle} data-autofocus />
    </p>
    <div class="actions">
      <button type="submit" class="btn btn-primary">Save</button>
      <button type="button" class="btn" onclick={() => (renameTarget = undefined)}>Cancel</button>
    </div>
  </form>
</ModalDialog>

<ModalDialog
  open={deleteTarget !== undefined}
  labelledBy="delete-heading"
  onclose={() => (deleteTarget = undefined)}
>
  <h2 id="delete-heading">Delete permanently?</h2>
  <p>“{deleteLabel}” and all of its rooms will be deleted for good. This cannot be undone.</p>
  <div class="actions">
    <button type="button" class="btn" data-autofocus onclick={() => (deleteTarget = undefined)}>
      Cancel
    </button>
    <button type="button" class="btn btn-danger" onclick={() => void confirmDelete()}>
      Delete permanently
    </button>
  </div>
</ModalDialog>

<style>
  .toolbar {
    margin-block: var(--space-4);
  }

  .dungeons {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: var(--space-3);
  }

  .dungeon {
    background: var(--color-surface-raised);
    border: var(--border-width) solid var(--color-border);
    padding: var(--space-4);
  }

  .dungeon h3,
  .title {
    margin: 0;
    font-size: var(--font-size-large);
    font-weight: bold;
  }

  .meta {
    margin: var(--space-2) 0 var(--space-3);
    color: var(--color-text-muted);
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
  }

  .trash {
    margin-top: var(--space-6);
  }

  .trash summary {
    display: flex;
    align-items: center;
    min-height: var(--target-min);
    font-weight: bold;
    cursor: pointer;
  }

  .problem {
    border: var(--border-width-strong) solid var(--color-warning);
    padding: var(--space-4);
    max-width: 40rem;
  }

  label {
    display: block;
    font-weight: bold;
    margin-bottom: var(--space-2);
  }

  input[type='text'] {
    width: 100%;
    min-height: var(--target-min);
    background: var(--color-surface-sunken);
    color: var(--color-text);
    border: var(--border-width-strong) solid var(--color-border-strong);
    border-radius: var(--radius);
    padding: 0 var(--space-3);
    font: inherit;
  }
</style>
