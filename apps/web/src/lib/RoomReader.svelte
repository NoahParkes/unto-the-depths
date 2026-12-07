<script lang="ts">
  import { isFeatureEntry, type RoomView } from '@utd/core'
  import { formatCreatures } from '../editor/creatureEdits.ts'
  import { describePart } from '../editor/panelLabels.ts'

  let { view, tier }: { view: RoomView; tier: number } = $props()
</script>

{#if view.description.trim() !== ''}
  <p>{view.description}</p>
{/if}

{#if view.entries.length === 0}
  <p class="muted">Nothing is written about this room yet.</p>
{:else}
  <ol class="entries">
    {#each view.entries as entry (isFeatureEntry(entry) ? entry.feature.id : entry.passageId)}
      <li>
        {#if isFeatureEntry(entry)}
          <p>
            <strong>{entry.letter}.{entry.label === undefined ? '' : ` ${entry.label}:`}</strong>
            {#if entry.feature.title.trim() !== ''}<em>{entry.feature.title}.</em>{/if}
            {entry.feature.text}
            {#if entry.feature.kind === 'roomTrap'}Hidden {entry.feature.hidden}.{/if}
            {#if entry.feature.kind === 'encounter' && entry.feature.creatures.length > 0}
              Creatures: {formatCreatures(entry.feature.creatures)}.
            {/if}
          </p>
          {#if entry.feature.parts.length > 0}
            <ul>
              {#each entry.feature.parts as part (part.id)}
                <li>{describePart(part, tier)}</li>
              {/each}
            </ul>
          {/if}
        {:else}
          <p>
            <strong>{entry.letter}. {entry.label}: {entry.directionName}.</strong>
            {entry.sign.text}
            Leads to room {entry.leadsTo}.
            {#if entry.sign.hints.length > 0}
              Hints: {entry.sign.hints
                .map((hint) => (hint === 'roomTrap' ? 'room trap' : hint))
                .join(', ')}.
            {/if}
          </p>
        {/if}
      </li>
    {/each}
  </ol>
{/if}

<style>
  .entries {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: var(--space-3);
  }

  .entries p {
    margin: 0;
  }

  ul {
    margin: var(--space-2) 0 0;
  }

  .muted {
    color: var(--color-text-muted);
  }
</style>
