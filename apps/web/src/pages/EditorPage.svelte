<script lang="ts">
  import type { DungeonRecord } from '@utd/core'
  import { untrack } from 'svelte'
  import {
    announcer,
    browserTimers,
    library,
    libraryStore,
    newId,
    notices,
  } from '../app/services.ts'
  import { createEditorSession, type EditorSession } from '../editor/editorSession.ts'
  import { openDungeon, type OpenResult } from '../editor/openDungeon.ts'
  import DungeonEditor from '../lib/DungeonEditor.svelte'
  import PageHeading from '../lib/PageHeading.svelte'
  import { dungeonLabel } from '../library/labels.ts'
  import { routeToHash, type Route } from '../router/routes.ts'

  let { route }: { route: Extract<Route, { name: 'editor' }> } = $props()

  let result = $state<OpenResult>()
  let session = $state.raw<EditorSession>()
  let openCount = 0
  let sessionVersion = $state(0)

  const dungeonId = $derived(route.dungeonId)
  const liveTitle = $derived.by(() => {
    void sessionVersion
    return session === undefined ? undefined : dungeonLabel(session.state().dungeon)
  })
  const heading = $derived(headingFor(result))
  const libraryHref = routeToHash({ name: 'library' })

  /**
   * Gives the heading for each state. It is the same heading element throughout, so keyboard focus
   * placed on it when the page opens stays there as the text changes.
   *
   * @param outcome What happened when the dungeon was opened, or undefined while it is loading.
   * @returns The heading text.
   */
  function headingFor(outcome: OpenResult | undefined): string {
    if (outcome === undefined) return 'Editor'
    switch (outcome.kind) {
      case 'ready':
        return liveTitle ?? dungeonLabel(outcome.record.dungeon)
      case 'trashed':
        return `${dungeonLabel(outcome.record.dungeon)} (in the trash)`
      case 'not-found':
        return 'Dungeon not found'
      case 'failed':
        return 'The dungeon could not be opened'
    }
  }

  /**
   * Gives the sentence announced to screen reader users once the dungeon has been read, because
   * the heading changes after focus has already landed on it.
   *
   * @param outcome What happened when the dungeon was opened.
   * @returns The sentence.
   */
  function announcementFor(outcome: OpenResult): string {
    switch (outcome.kind) {
      case 'ready':
        return `Opened ${dungeonLabel(outcome.record.dungeon)}.`
      case 'trashed':
        return `${dungeonLabel(outcome.record.dungeon)} is in the trash.`
      case 'not-found':
        return 'Dungeon not found.'
      case 'failed':
        return `The dungeon could not be opened. ${outcome.message}`
    }
  }

  /**
   * Starts an editing session for a dungeon that has been opened.
   *
   * @param record The stored record.
   * @returns The session.
   */
  function startSession(record: DungeonRecord): EditorSession {
    return createEditorSession({
      store: libraryStore,
      record,
      newId,
      timers: browserTimers,
      now: () => Date.now(),
      initialRoomId: route.roomId,
      announce: (message, politeness) => announcer.announce(message, politeness),
      notify: (notice) => {
        notices.show(notice)
      },
    })
  }

  /**
   * Saves the current session's unsaved changes and then stops it, so nothing is lost when the
   * editor is left.
   */
  function retireSession(): void {
    const old = session
    session = undefined
    if (old !== undefined) void old.flush().finally(() => old.dispose())
  }

  /**
   * Reads a dungeon and shows the outcome, unless the page has moved on to another dungeon or
   * been closed in the meantime.
   *
   * @param id The dungeon's ID.
   */
  async function open(id: string): Promise<void> {
    const mine = ++openCount
    retireSession()
    result = undefined
    const outcome = await openDungeon(libraryStore, id)
    if (mine !== openCount) return
    result = outcome
    if (outcome.kind === 'ready') session = startSession(outcome.record)
    announcer.announce(announcementFor(outcome), outcome.kind === 'failed' ? 'assertive' : 'polite')
  }

  /**
   * Takes the dungeon out of the trash and opens it.
   */
  async function restoreAndOpen(): Promise<void> {
    await library.refresh()
    if (await library.restore(dungeonId)) await open(dungeonId)
  }

  $effect(() => {
    const id = dungeonId
    untrack(() => {
      void open(id)
    })
    return () => {
      openCount += 1
      retireSession()
    }
  })
  $effect(() => {
    const current = session
    if (current === undefined) return
    return current.subscribe(() => {
      sessionVersion += 1
    })
  })
</script>

<PageHeading>{heading}</PageHeading>

{#if result === undefined}
  <p>Opening the dungeon…</p>
{:else if result.kind === 'ready'}
  {#if session}
    <DungeonEditor {session} />
  {/if}
{:else if result.kind === 'trashed'}
  <p>This dungeon is in the trash. Restore it to open and edit it.</p>
  <div class="actions">
    <button type="button" class="btn btn-primary" onclick={() => void restoreAndOpen()}>
      Restore
    </button>
    <a href={libraryHref}>Back to the library</a>
  </div>
{:else if result.kind === 'not-found'}
  <p>There is no dungeon at this address. It may have been deleted.</p>
  <p><a href={libraryHref}>Back to the library</a></p>
{:else}
  <p>{result.message}</p>
  <div class="actions">
    <button type="button" class="btn" onclick={() => void open(dungeonId)}>Try again</button>
    <a href={libraryHref}>Back to the library</a>
  </div>
{/if}

<style>
  .actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-4);
  }
</style>
