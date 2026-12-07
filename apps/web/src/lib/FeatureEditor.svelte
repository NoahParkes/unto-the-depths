<script lang="ts">
  import {
    PART_KINDS,
    addPart,
    moveFeature,
    removeFeature,
    updateFeature,
    type FeatureEntry,
    type FeaturePatch,
    type PartKind,
    type Room,
  } from '@utd/core'
  import { announcer, newId } from '../app/services.ts'
  import type { EditorSession } from '../editor/editorSession.ts'
  import { featureMoveTarget } from '../editor/featureMoves.ts'
  import { PART_LABELS } from '../editor/panelLabels.ts'
  import CreatureList from './CreatureList.svelte'
  import CheckField from './fields/CheckField.svelte'
  import NumberField from './fields/NumberField.svelte'
  import TextField from './fields/TextField.svelte'
  import { focusSoon } from './focusSoon.ts'
  import PartEditor from './PartEditor.svelte'

  let {
    session,
    room,
    entry,
    tier,
  }: { session: EditorSession; room: Room; entry: FeatureEntry; tier: number } = $props()

  const feature = $derived(entry.feature)
  const heading = $derived(`${entry.letter}. ${entry.label ?? 'Detail'}`)
  const upTarget = $derived(featureMoveTarget(room.features, feature.id, -1))
  const downTarget = $derived(featureMoveTarget(room.features, feature.id, 1))

  /**
   * Edits the feature's own fields.
   *
   * @param change The new values.
   * @param key Merges a run of edits with this key into one undo step.
   */
  function patch(change: FeaturePatch, key?: string): void {
    session.edit(
      'Edit feature',
      (dungeon, roomId) => updateFeature(dungeon, roomId, feature.id, change),
      { coalesceKey: key === undefined ? undefined : `${key}:${feature.id}` },
    )
  }

  /**
   * Moves the feature up or down among features of its own kind, keeping focus on the button that
   * was pressed, which keeps its identity when the letters change.
   *
   * @param delta -1 for up, 1 for down.
   */
  function move(delta: -1 | 1): void {
    const target = delta === -1 ? upTarget : downTarget
    const direction = delta === -1 ? 'up' : 'down'
    if (target === undefined) {
      announcer.announce(`${heading} cannot move any further ${direction}.`)
      return
    }
    session.edit(
      'Move feature',
      (dungeon, roomId) => moveFeature(dungeon, roomId, feature.id, target),
      { announce: `Moved ${heading} ${direction}.` },
    )
    void focusSoon(`feature-${feature.id}-${direction}`)
  }

  /**
   * Removes the feature, then puts focus on the list heading, because the feature's controls are gone.
   */
  function remove(): void {
    const removed = session.edit(
      'Remove feature',
      (dungeon, roomId) => removeFeature(dungeon, roomId, feature.id),
      { announce: `Removed ${heading}.` },
    )
    if (removed) void focusSoon('features-heading')
  }

  /**
   * Adds a part to the feature and puts focus in its first field.
   *
   * @param kind The kind of part.
   */
  function addPartOfKind(kind: PartKind): void {
    const created: { id: string | undefined } = { id: undefined }
    const added = session.edit(
      'Add part',
      (dungeon, roomId) => {
        const result = addPart({ newId }, dungeon, roomId, feature.id, kind)
        created.id = result.partId
        return result.dungeon
      },
      { announce: `Added ${PART_LABELS[kind].toLowerCase()} to feature ${entry.letter}.` },
    )
    if (added && created.id !== undefined) void focusSoon(`part-${created.id}-first`)
  }
</script>

<div role="group" aria-labelledby="feature-{feature.id}-heading">
  <h4 id="feature-{feature.id}-heading">{heading}</h4>

  <TextField
    id="feature-{feature.id}-title"
    label="Title"
    value={feature.title}
    oninput={(title) => patch({ title }, 'feature-title')}
  />
  <TextField
    id="feature-{feature.id}-text"
    label="Text"
    multiline
    value={feature.text}
    oninput={(text) => patch({ text }, 'feature-text')}
  />
  {#if feature.kind === 'roomTrap'}
    <NumberField
      id="feature-{feature.id}-hidden"
      label="Hidden (successes needed to spot it)"
      value={feature.hidden}
      min={1}
      onchange={(hidden) => patch({ hidden })}
    />
  {:else if feature.kind === 'detail'}
    <CheckField
      id="feature-{feature.id}-trapped"
      label="Trapped"
      checked={feature.trapped}
      onchange={(trapped) => patch({ trapped })}
    />
  {:else}
    <CreatureList
      featureId={feature.id}
      featureLetter={entry.letter}
      creatures={feature.creatures}
      onchange={(creatures) => patch({ creatures })}
    />
  {/if}

  {#each feature.parts as part, index (part.id)}
    <PartEditor
      {session}
      featureId={feature.id}
      featureLetter={entry.letter}
      {part}
      {index}
      count={feature.parts.length}
      {tier}
    />
  {/each}

  <div class="buttons" role="group" aria-label="Add a part to feature {entry.letter}">
    {#each PART_KINDS as kind (kind)}
      <button
        type="button"
        class="btn"
        aria-label="Add {PART_LABELS[kind].toLowerCase()} to feature {entry.letter}"
        onclick={() => addPartOfKind(kind)}
      >
        Add {PART_LABELS[kind].toLowerCase()}
      </button>
    {/each}
  </div>

  <div class="buttons">
    <button
      type="button"
      id="feature-{feature.id}-up"
      class="btn"
      aria-disabled={upTarget === undefined}
      aria-label="Move up: feature {entry.letter}"
      onclick={() => move(-1)}
    >
      Move up
    </button>
    <button
      type="button"
      id="feature-{feature.id}-down"
      class="btn"
      aria-disabled={downTarget === undefined}
      aria-label="Move down: feature {entry.letter}"
      onclick={() => move(1)}
    >
      Move down
    </button>
    <button
      type="button"
      class="btn btn-danger"
      aria-label="Remove feature {entry.letter}"
      onclick={remove}
    >
      Remove
    </button>
  </div>
</div>

<style>
  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    margin-block: var(--space-3);
  }
</style>
