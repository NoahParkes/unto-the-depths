<script lang="ts">
  import {
    buildDungeonViews,
    formatRoomHeading,
    isFirstDay,
    targetNumberForTier,
    type Dungeon,
  } from '@utd/core'
  import { UNTITLED_ROOM } from '../editor/roomDescriptions.ts'
  import RoomReader from './RoomReader.svelte'

  let { dungeon }: { dungeon: Dungeon } = $props()

  const views = $derived(buildDungeonViews(dungeon, { hideBlankSigns: true }))
  const tier = $derived(dungeon.hostilityTier)
  const overview = $derived(dungeon.overview)
</script>

<div class="document">
  <p class="tier">
    Hostility tier {tier}{isFirstDay(tier) ? ' (First Day)' : ''}: default target number
    {targetNumberForTier(tier)}.
  </p>
  {#if overview.premise.trim() !== ''}<p>{overview.premise}</p>{/if}
  {#if overview.adapting.trim() !== ''}
    <h2>Adapting this dungeon</h2>
    <p>{overview.adapting}</p>
  {/if}
  {#if overview.specialRules.length > 0}
    <h2>Special rules</h2>
    <dl>
      {#each overview.specialRules as rule (rule.id)}
        <dt>{rule.title.trim() === '' ? 'Untitled rule' : rule.title}</dt>
        <dd>{rule.text}</dd>
      {/each}
    </dl>
  {/if}

  <h2>Rooms</h2>
  {#each views as view (view.roomId)}
    <section class="room" aria-labelledby="room-{view.roomId}">
      <h3 id="room-{view.roomId}">
        {formatRoomHeading({
          number: view.number,
          title: view.title.trim() === '' ? UNTITLED_ROOM : view.title,
          flags: view.flags,
        })}
      </h3>
      <RoomReader {view} {tier} />
    </section>
  {/each}
</div>

<style>
  /* The document is always black on white, like paper, whatever theme the app is in. */
  .document {
    --color-text: #000;
    --color-text-muted: #333;
    --color-border: #555;
    background: #fff;
    color: #000;
    padding: var(--space-4);
    max-width: 50rem;
  }

  .tier {
    font-style: italic;
  }

  .room {
    margin-block: var(--space-4);
    break-inside: avoid;
  }

  dt {
    font-weight: bold;
  }

  dd {
    margin: 0 0 var(--space-2);
  }

  @media print {
    .document {
      padding: 0;
      max-width: none;
    }
  }
</style>
