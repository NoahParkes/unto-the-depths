<script lang="ts">
  import { movePart, removePart, updatePart, type Part, type PartPatch } from '@utd/core'
  import { announcer } from '../app/services.ts'
  import { newCheck } from '../editor/checkEdits.ts'
  import type { EditorSession } from '../editor/editorSession.ts'
  import { partMoveTarget } from '../editor/featureMoves.ts'
  import { PART_LABELS } from '../editor/panelLabels.ts'
  import CheckEditor from './CheckEditor.svelte'
  import NumberField from './fields/NumberField.svelte'
  import TextField from './fields/TextField.svelte'
  import { focusSoon } from './focusSoon.ts'

  let {
    session,
    featureId,
    featureLetter,
    part,
    index,
    count,
    tier,
  }: {
    session: EditorSession
    featureId: string
    featureLetter: string
    part: Part
    index: number
    count: number
    tier: number
  } = $props()

  const label = $derived(`${PART_LABELS[part.kind]} ${index + 1} of ${count}`)
  const where = $derived(`in feature ${featureLetter}`)

  /**
   * Edits the part's own fields.
   *
   * @param change The new values.
   * @param key Merges a run of edits with this key into one undo step.
   */
  function patch(change: PartPatch, key?: string): void {
    session.edit(
      'Edit part',
      (dungeon, roomId) => updatePart(dungeon, roomId, featureId, part.id, change),
      { coalesceKey: key === undefined ? undefined : `${key}:${part.id}` },
    )
  }

  /**
   * Moves the part up or down in its feature, keeping focus on the button that was pressed.
   *
   * @param delta -1 for up, 1 for down.
   */
  function move(delta: -1 | 1): void {
    const target = partMoveTarget(count, index, delta)
    const direction = delta === -1 ? 'up' : 'down'
    if (target === undefined) {
      announcer.announce(`${label} cannot move any further ${direction}.`)
      return
    }
    session.edit(
      'Move part',
      (dungeon, roomId) => movePart(dungeon, roomId, featureId, part.id, target),
      { announce: `Moved ${label} ${direction}.` },
    )
    void focusSoon(`part-${part.id}-${direction}`)
  }

  /**
   * Removes the part, then puts focus on the feature's title, because the part's controls are gone.
   */
  function remove(): void {
    const removed = session.edit(
      'Remove part',
      (dungeon, roomId) => removePart(dungeon, roomId, featureId, part.id),
      { announce: `Removed ${label} ${where}.` },
    )
    if (removed) void focusSoon(`feature-${featureId}-title`)
  }
</script>

<div class="part" role="group" aria-label={label}>
  {#if part.kind === 'note'}
    <TextField
      id="part-{part.id}-first"
      label={PART_LABELS[part.kind]}
      multiline
      value={part.text}
      oninput={(text) => patch({ text }, 'part-text')}
    />
  {:else if part.kind === 'trigger' || part.kind === 'effect' || part.kind === 'disarm'}
    <TextField
      id="part-{part.id}-first"
      label={PART_LABELS[part.kind]}
      multiline
      value={part.text}
      oninput={(text) => patch({ text }, 'part-text')}
    />
    {#if part.check === undefined}
      <button
        type="button"
        class="btn"
        aria-label="Add a check to {label} {where}"
        onclick={() => patch({ check: newCheck() })}
      >
        Add a check
      </button>
    {:else}
      <CheckEditor
        idPrefix="part-{part.id}"
        check={part.check}
        {tier}
        onchange={(check) => patch({ check })}
      />
      <button
        type="button"
        class="btn btn-danger"
        aria-label="Remove check from {label} {where}"
        onclick={() => patch({ check: null })}
      >
        Remove check
      </button>
    {/if}
  {:else if part.kind === 'check'}
    <CheckEditor
      idPrefix="part-{part.id}"
      abilityId="part-{part.id}-first"
      check={part.check}
      {tier}
      onchange={(check) => patch({ check })}
    />
    <TextField
      id="part-{part.id}-text"
      label="Description (optional)"
      multiline
      value={part.text ?? ''}
      oninput={(text) => patch({ text: text === '' ? null : text }, 'part-text')}
    />
  {:else}
    <TextField
      id="part-{part.id}-first"
      label="Name"
      value={part.name}
      oninput={(name) => patch({ name }, 'part-name')}
    />
    <TextField
      id="part-{part.id}-text"
      label="Details"
      value={part.text ?? ''}
      oninput={(text) => patch({ text: text === '' ? null : text }, 'part-details')}
    />
    <NumberField
      id="part-{part.id}-value"
      label="Treasure value"
      value={part.value}
      min={0}
      optional
      onchange={(value) => patch({ value: value ?? null })}
    />
  {/if}

  <div class="buttons">
    <button
      type="button"
      id="part-{part.id}-up"
      class="btn"
      aria-disabled={partMoveTarget(count, index, -1) === undefined}
      aria-label="Move up: {label} {where}"
      onclick={() => move(-1)}
    >
      Move up
    </button>
    <button
      type="button"
      id="part-{part.id}-down"
      class="btn"
      aria-disabled={partMoveTarget(count, index, 1) === undefined}
      aria-label="Move down: {label} {where}"
      onclick={() => move(1)}
    >
      Move down
    </button>
    <button
      type="button"
      class="btn btn-danger"
      aria-label="Remove {label} {where}"
      onclick={remove}
    >
      Remove
    </button>
  </div>
</div>

<style>
  .part {
    border-left: var(--border-width-strong) solid var(--color-border);
    padding-left: var(--space-3);
    margin-block: var(--space-3);
  }

  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }
</style>
