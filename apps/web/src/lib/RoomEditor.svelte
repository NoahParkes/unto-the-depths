<script lang="ts">
  import {
    FEATURE_KINDS,
    addFeature,
    isFeatureEntry,
    updateRoom,
    type FeatureKind,
    type Room,
    type RoomView,
  } from '@utd/core'
  import { newId } from '../app/services.ts'
  import type { EditorSession } from '../editor/editorSession.ts'
  import { FEATURE_KIND_LABELS } from '../editor/panelLabels.ts'
  import CheckField from './fields/CheckField.svelte'
  import NumberField from './fields/NumberField.svelte'
  import TextField from './fields/TextField.svelte'
  import FeatureEditor from './FeatureEditor.svelte'
  import { focusSoon } from './focusSoon.ts'
  import SignEditor from './SignEditor.svelte'

  let {
    session,
    room,
    view,
    tier,
  }: { session: EditorSession; room: Room; view: RoomView; tier: number } = $props()
  /**
   * Adds a feature to the room and puts focus in its title.
   *
   * @param kind The kind of feature.
   */
  function addFeatureOfKind(kind: FeatureKind): void {
    const created: { id: string | undefined } = { id: undefined }
    const added = session.edit(
      'Add feature',
      (dungeon, roomId) => {
        const result = addFeature({ newId }, dungeon, roomId, kind)
        created.id = result.featureId
        return result.dungeon
      },
      { announce: `Added ${FEATURE_KIND_LABELS[kind].toLowerCase()}.` },
    )
    if (added && created.id !== undefined) void focusSoon(`feature-${created.id}-title`)
  }
</script>

<div role="group" aria-labelledby="room-fields-heading">
  <h3 id="room-fields-heading">Room details</h3>
  <TextField
    id="room-title"
    label="Title"
    value={room.title}
    oninput={(title) =>
      session.edit('Edit room title', (dungeon, roomId) => updateRoom(dungeon, roomId, { title }), {
        coalesceKey: `room-title:${room.id}`,
      })}
  />
  <TextField
    id="room-description"
    label="Description"
    multiline
    rows={4}
    value={room.description}
    oninput={(description) =>
      session.edit(
        'Edit room description',
        (dungeon, roomId) => updateRoom(dungeon, roomId, { description }),
        { coalesceKey: `room-description:${room.id}` },
      )}
  />
  <CheckField
    id="room-dark"
    label="Dark (the room has no light)"
    checked={room.dark}
    onchange={(dark) =>
      session.edit(dark ? 'Make room dark' : 'Make room lit', (dungeon, roomId) =>
        updateRoom(dungeon, roomId, { dark }),
      )}
  />
  <NumberField
    id="room-number"
    label="Room number"
    value={view.number}
    min={1}
    onchange={(number) => {
      if (number !== undefined) session.setRoomNumber(number)
    }}
  />
</div>

<h3 id="features-heading" tabindex="-1">Features and signs</h3>
{#if view.entries.length === 0}
  <p class="muted">Nothing here yet. Add a feature below.</p>
{:else}
  <ol class="entries">
    {#each view.entries as entry (isFeatureEntry(entry) ? entry.feature.id : entry.passageId)}
      <li>
        {#if isFeatureEntry(entry)}
          <FeatureEditor {session} {room} {entry} {tier} />
        {:else}
          <SignEditor {session} {room} {entry} />
        {/if}
      </li>
    {/each}
  </ol>
{/if}

<div class="buttons" role="group" aria-label="Add a feature">
  {#each FEATURE_KINDS as kind (kind)}
    <button type="button" class="btn" onclick={() => addFeatureOfKind(kind)}>
      Add {FEATURE_KIND_LABELS[kind].toLowerCase()}
    </button>
  {/each}
</div>

<style>
  .entries {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: var(--space-4);
  }

  .entries li {
    border: var(--border-width) solid var(--color-border);
    padding: var(--space-3);
  }

  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    margin-block: var(--space-4);
  }

  .muted {
    color: var(--color-text-muted);
  }
</style>
