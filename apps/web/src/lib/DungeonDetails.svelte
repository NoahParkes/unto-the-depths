<script lang="ts">
  import {
    addSpecialRule,
    isFirstDay,
    moveSpecialRule,
    removeSpecialRule,
    targetNumberForTier,
    updateDungeon,
    updateOverview,
    updateSpecialRule,
  } from '@utd/core'
  import { announcer, newId } from '../app/services.ts'
  import { settingsState } from '../app/state.svelte.ts'
  import type { EditorSession, EditorState } from '../editor/editorSession.ts'
  import { partMoveTarget } from '../editor/featureMoves.ts'
  import { HOSTILITY_OPTIONS } from '../editor/hostilityOptions.ts'
  import TextField from './fields/TextField.svelte'
  import { focusSoon } from './focusSoon.ts'

  let { session, editor }: { session: EditorSession; editor: EditorState } = $props()

  const dungeon = $derived(editor.dungeon)
  const rules = $derived(dungeon.overview.specialRules)
  const editing = $derived(settingsState.current.editorMode === 'editor')

  /**
   * Applies the hostility tier chosen in the selector.
   *
   * @param event The change event of the selector.
   */
  function chooseTier(event: Event & { currentTarget: HTMLSelectElement }): void {
    const tier = Number(event.currentTarget.value)
    if (!HOSTILITY_OPTIONS.some((option) => option.tier === tier)) return
    session.edit(
      'Change hostility tier',
      (current) => updateDungeon(current, { hostilityTier: tier }),
      {
        announce: `Hostility tier ${tier}. Default target number ${targetNumberForTier(tier)}.`,
      },
    )
  }

  /**
   * Adds a special rule and puts focus in its title.
   */
  function addRule(): void {
    const created: { id: string | undefined } = { id: undefined }
    const added = session.edit(
      'Add special rule',
      (current) => {
        const result = addSpecialRule({ newId }, current)
        created.id = result.ruleId
        return result.dungeon
      },
      { announce: 'Added a special rule.' },
    )
    if (added && created.id !== undefined) void focusSoon(`rule-${created.id}-title`)
  }

  /**
   * Moves a special rule up or down, keeping focus on the button that was pressed.
   *
   * @param ruleId The rule.
   * @param index The rule's position.
   * @param delta -1 for up, 1 for down.
   */
  function moveRule(ruleId: string, index: number, delta: -1 | 1): void {
    const target = partMoveTarget(rules.length, index, delta)
    const direction = delta === -1 ? 'up' : 'down'
    if (target === undefined) {
      announcer.announce(`Special rule ${index + 1} cannot move any further ${direction}.`)
      return
    }
    session.edit('Move special rule', (current) => moveSpecialRule(current, ruleId, target), {
      announce: `Moved special rule ${index + 1} ${direction}.`,
    })
    void focusSoon(`rule-${ruleId}-${direction}`)
  }

  /**
   * Removes a special rule, then puts focus on the list heading, because the rule's controls are gone.
   *
   * @param ruleId The rule.
   * @param index The rule's position.
   */
  function removeRule(ruleId: string, index: number): void {
    const removed = session.edit(
      'Remove special rule',
      (current) => removeSpecialRule(current, ruleId),
      { announce: `Removed special rule ${index + 1}.` },
    )
    if (removed) void focusSoon('special-rules-heading')
  }
</script>

<details class="details">
  <summary><h2>Dungeon details</h2></summary>

  {#if editing}
    <TextField
      id="dungeon-title"
      label="Dungeon title"
      value={dungeon.title}
      oninput={(title) =>
        session.edit('Edit dungeon title', (current) => updateDungeon(current, { title }), {
          coalesceKey: 'dungeon-title',
        })}
    />

    <div class="field">
      <label for="dungeon-tier">Hostility tier</label>
      <select id="dungeon-tier" value={String(dungeon.hostilityTier)} onchange={chooseTier}>
        {#each HOSTILITY_OPTIONS as option (option.tier)}
          <option value={String(option.tier)}>{option.label}</option>
        {/each}
      </select>
    </div>

    <TextField
      id="dungeon-premise"
      label="Premise"
      multiline
      rows={5}
      value={dungeon.overview.premise}
      oninput={(premise) =>
        session.edit('Edit premise', (current) => updateOverview(current, { premise }), {
          coalesceKey: 'overview-premise',
        })}
    />
    <TextField
      id="dungeon-adapting"
      label="Adapting this dungeon"
      multiline
      rows={4}
      value={dungeon.overview.adapting}
      oninput={(adapting) =>
        session.edit('Edit adapting notes', (current) => updateOverview(current, { adapting }), {
          coalesceKey: 'overview-adapting',
        })}
    />

    <h3 id="special-rules-heading" tabindex="-1">Special rules</h3>
    {#if rules.length === 0}
      <p class="muted">No special rules yet.</p>
    {:else}
      <ol class="rules">
        {#each rules as rule, index (rule.id)}
          <li>
            <div role="group" aria-label="Special rule {index + 1} of {rules.length}">
              <TextField
                id="rule-{rule.id}-title"
                label="Title"
                value={rule.title}
                oninput={(title) =>
                  session.edit(
                    'Edit special rule',
                    (current) => updateSpecialRule(current, rule.id, { title }),
                    { coalesceKey: `rule-title:${rule.id}` },
                  )}
              />
              <TextField
                id="rule-{rule.id}-text"
                label="Text"
                multiline
                value={rule.text}
                oninput={(text) =>
                  session.edit(
                    'Edit special rule',
                    (current) => updateSpecialRule(current, rule.id, { text }),
                    { coalesceKey: `rule-text:${rule.id}` },
                  )}
              />
              <div class="buttons">
                <button
                  type="button"
                  id="rule-{rule.id}-up"
                  class="btn"
                  aria-disabled={partMoveTarget(rules.length, index, -1) === undefined}
                  aria-label="Move up: special rule {index + 1}"
                  onclick={() => moveRule(rule.id, index, -1)}
                >
                  Move up
                </button>
                <button
                  type="button"
                  id="rule-{rule.id}-down"
                  class="btn"
                  aria-disabled={partMoveTarget(rules.length, index, 1) === undefined}
                  aria-label="Move down: special rule {index + 1}"
                  onclick={() => moveRule(rule.id, index, 1)}
                >
                  Move down
                </button>
                <button
                  type="button"
                  class="btn btn-danger"
                  aria-label="Remove special rule {index + 1}"
                  onclick={() => removeRule(rule.id, index)}
                >
                  Remove
                </button>
              </div>
            </div>
          </li>
        {/each}
      </ol>
    {/if}
    <button type="button" class="btn" onclick={addRule}>Add special rule</button>
  {:else}
    <p>
      <strong>{dungeon.title.trim() === '' ? 'Untitled dungeon' : dungeon.title}.</strong>
      Hostility tier {dungeon.hostilityTier}{isFirstDay(dungeon.hostilityTier)
        ? ' (First Day)'
        : ''}: default target number {targetNumberForTier(dungeon.hostilityTier)}.
    </p>
    {#if dungeon.overview.premise.trim() !== ''}<p>{dungeon.overview.premise}</p>{/if}
    {#if dungeon.overview.adapting.trim() !== ''}
      <h3>Adapting this dungeon</h3>
      <p>{dungeon.overview.adapting}</p>
    {/if}
    {#if rules.length > 0}
      <h3>Special rules</h3>
      <dl>
        {#each rules as rule (rule.id)}
          <dt>{rule.title.trim() === '' ? 'Untitled rule' : rule.title}</dt>
          <dd>{rule.text}</dd>
        {/each}
      </dl>
    {/if}
  {/if}
</details>

<style>
  .details {
    background: var(--color-surface-raised);
    border: var(--border-width) solid var(--color-border);
    padding: var(--space-3) var(--space-4);
    margin-bottom: var(--space-5);
  }

  summary {
    display: flex;
    align-items: center;
    min-height: var(--target-min);
    cursor: pointer;
  }

  summary h2 {
    margin: 0;
    font-size: var(--font-size-large);
  }

  .rules {
    list-style: none;
    margin: 0 0 var(--space-3);
    padding: 0;
    display: grid;
    gap: var(--space-3);
  }

  .rules li {
    border: var(--border-width) solid var(--color-border);
    padding: var(--space-3);
  }

  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }

  .muted {
    color: var(--color-text-muted);
  }
</style>
