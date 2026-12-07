<script lang="ts">
  import type { CreatureRef } from '@utd/core'
  import { announcer } from '../app/services.ts'
  import {
    addCreature,
    removeCreature,
    renameCreature,
    setCreatureCount,
  } from '../editor/creatureEdits.ts'
  import CommitField from './fields/CommitField.svelte'
  import NumberField from './fields/NumberField.svelte'
  import { focusSoon } from './focusSoon.ts'

  let {
    featureId,
    featureLetter,
    creatures,
    onchange,
  }: {
    featureId: string
    featureLetter: string
    creatures: CreatureRef[]
    onchange: (creatures: CreatureRef[]) => void
  } = $props()

  let newName = $state('')

  /**
   * Adds the creature named in the new-creature box, and puts focus in its name.
   */
  function add(): void {
    const next = addCreature(creatures, newName)
    if (next === undefined) {
      announcer.announce('Enter a creature name first.')
      return
    }
    onchange(next)
    announcer.announce(`Added ${newName.trim()} to encounter ${featureLetter}.`)
    newName = ''
    void focusSoon(`creature-${featureId}-${next.length - 1}-name`)
  }

  /**
   * Renames a creature, refusing an empty name.
   *
   * @param index The creature's position.
   * @param text The name typed.
   */
  function rename(index: number, text: string): void {
    const next = renameCreature(creatures, index, text)
    if (next === undefined) announcer.announce('A creature needs a name.')
    else onchange(next)
  }

  /**
   * Sets a creature's count, refusing anything that is not a whole number of at least 1.
   *
   * @param index The creature's position.
   * @param count The count typed, or undefined if the field was emptied.
   */
  function setCount(index: number, count: number | undefined): void {
    const next = setCreatureCount(creatures, index, count)
    if (next === undefined) announcer.announce('A count must be a whole number of at least 1.')
    else onchange(next)
  }

  /**
   * Removes a creature, then puts focus on the new-creature box, because the row that had it is gone.
   *
   * @param index The creature's position.
   */
  function remove(index: number): void {
    const next = removeCreature(creatures, index)
    if (next === undefined) return
    onchange(next)
    announcer.announce(`Removed ${creatures[index]?.name ?? 'the creature'}.`)
    void focusSoon(`creature-${featureId}-new`)
  }
</script>

<div role="group" aria-label="Creatures in encounter {featureLetter}">
  {#if creatures.length > 0}
    <ul class="creatures">
      {#each creatures as creature, index (index)}
        <li>
          <div role="group" aria-label="Creature {index + 1}: {creature.name}">
            <CommitField
              id="creature-{featureId}-{index}-name"
              label="Name"
              value={creature.name}
              oncommit={(text) => rename(index, text)}
            />
            <NumberField
              id="creature-{featureId}-{index}-count"
              label="Count (optional)"
              value={creature.count}
              min={1}
              optional
              onchange={(count) => setCount(index, count)}
            />
            <button
              type="button"
              class="btn btn-danger"
              aria-label="Remove creature {creature.name}"
              onclick={() => remove(index)}
            >
              Remove
            </button>
          </div>
        </li>
      {/each}
    </ul>
  {/if}

  <div class="field">
    <label for="creature-{featureId}-new">New creature name</label>
    <input
      id="creature-{featureId}-new"
      type="text"
      bind:value={newName}
      onkeydown={(event) => {
        if (event.key === 'Enter') {
          event.preventDefault()
          add()
        }
      }}
    />
  </div>
  <button type="button" class="btn" onclick={add}>Add creature</button>
</div>

<style>
  .creatures {
    list-style: none;
    margin: 0 0 var(--space-3);
    padding: 0;
    display: grid;
    gap: var(--space-3);
  }
</style>
