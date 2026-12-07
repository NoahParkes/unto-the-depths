<script lang="ts">
  import { SIGN_HINTS, updateSign, type Room, type SignEntry } from '@utd/core'
  import type { EditorSession } from '../editor/editorSession.ts'
  import CheckField from './fields/CheckField.svelte'
  import TextField from './fields/TextField.svelte'

  let { session, room, entry }: { session: EditorSession; room: Room; entry: SignEntry } = $props()

  const heading = $derived(`${entry.letter}. Sign: ${entry.directionName}`)
  const HINT_LABELS = {
    encounter: 'Hints at an encounter',
    roomTrap: 'Hints at a room trap',
  } as const

  /**
   * Turns one hint on or off.
   *
   * @param hint The hint.
   * @param on Whether it should be on.
   */
  function setHint(hint: (typeof SIGN_HINTS)[number], on: boolean): void {
    const hints = SIGN_HINTS.filter((candidate) =>
      candidate === hint ? on : entry.sign.hints.includes(candidate),
    )
    session.edit('Edit sign', (dungeon, roomId) =>
      updateSign(dungeon, entry.passageId, roomId, { hints }),
    )
  }
</script>

<div role="group" aria-labelledby="sign-{entry.passageId}-heading">
  <h4 id="sign-{entry.passageId}-heading">{heading}</h4>
  <p class="leads">Leads to room {entry.leadsTo}.</p>
  <TextField
    id="sign-{entry.passageId}-text"
    label="Text"
    multiline
    value={entry.sign.text}
    oninput={(text) =>
      session.edit(
        'Edit sign',
        (dungeon, roomId) => updateSign(dungeon, entry.passageId, roomId, { text }),
        { coalesceKey: `sign:${entry.passageId}:${room.id}` },
      )}
  />
  {#each SIGN_HINTS as hint (hint)}
    <CheckField
      id="sign-{entry.passageId}-{hint}"
      label={HINT_LABELS[hint]}
      checked={entry.sign.hints.includes(hint)}
      onchange={(on) => setHint(hint, on)}
    />
  {/each}
</div>

<style>
  .leads {
    margin: 0;
    color: var(--color-text-muted);
  }
</style>
