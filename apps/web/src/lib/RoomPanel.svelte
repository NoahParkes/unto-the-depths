<script lang="ts">
  import { buildRoomView, formatRoomHeading, requireRoom } from '@utd/core'
  import { announcer, settings } from '../app/services.ts'
  import { settingsState } from '../app/state.svelte.ts'
  import type { EditorSession, EditorState } from '../editor/editorSession.ts'
  import { UNTITLED_ROOM } from '../editor/roomDescriptions.ts'
  import RoomEditor from './RoomEditor.svelte'
  import RoomReader from './RoomReader.svelte'

  let { session, editor }: { session: EditorSession; editor: EditorState } = $props()

  const room = $derived(requireRoom(editor.dungeon, editor.selectedRoomId))
  const editing = $derived(settingsState.current.editorMode === 'editor')
  const view = $derived(
    buildRoomView(editor.dungeon, editor.selectedRoomId, { hideBlankSigns: !editing }),
  )
  const heading = $derived(
    formatRoomHeading({
      number: view.number,
      title: view.title.trim() === '' ? UNTITLED_ROOM : view.title,
      flags: view.flags,
    }),
  )

  /**
   * Switches between reading the room and editing it, and remembers the choice.
   */
  function toggleMode(): void {
    const next = editing ? 'reader' : 'editor'
    settings.update({ editorMode: next })
    announcer.announce(next === 'reader' ? 'Reader view.' : 'Editor view.')
  }
</script>

<section class="panel" data-testid="room-panel" aria-labelledby="room-heading">
  <div class="header">
    <h2 id="room-heading">{heading}</h2>
    <button type="button" class="btn" onclick={toggleMode}>
      {editing ? 'Switch to reader view' : 'Switch to editor view'}
    </button>
  </div>

  {#if editing}
    <RoomEditor {session} {room} {view} tier={editor.dungeon.hostilityTier} />
  {:else}
    <RoomReader {view} tier={editor.dungeon.hostilityTier} />
  {/if}
</section>

<style>
  .panel {
    background: var(--color-surface-raised);
    border: var(--border-width) solid var(--color-border);
    padding: var(--space-4);
  }

  .header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
    margin-bottom: var(--space-3);
  }

  h2 {
    margin: 0;
  }
</style>
