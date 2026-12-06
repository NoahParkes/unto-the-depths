<script lang="ts">
  import { DIRECTIONS, getRoomNumber, type Direction } from '@utd/core'
  import { tick } from 'svelte'
  import type { EditorSession, EditorState } from '../editor/editorSession.ts'
  import { computeMapLayout } from '../editor/mapLayout.ts'
  import {
    DIRECTION_NAMES,
    describeRoom,
    previewAddRoom,
    type RoomDescription,
  } from '../editor/roomDescriptions.ts'

  let { session, editor }: { session: EditorSession; editor: EditorState } = $props()

  const ARROW_DIRECTIONS = new Map<string, Direction>([
    ['ArrowUp', 'N'],
    ['ArrowRight', 'E'],
    ['ArrowDown', 'S'],
    ['ArrowLeft', 'W'],
  ])

  let frame = $state<HTMLDivElement>()
  let mapHasFocus = false
  let previousSelected: string | undefined

  const layout = $derived(computeMapLayout(editor.dungeon))
  const descriptions = $derived(
    new Map(
      layout.rooms.map((placed): [string, RoomDescription] => [
        placed.id,
        describeRoom(editor.dungeon, placed.id, editor.unreachableRoomIds),
      ]),
    ),
  )
  const addButtons = $derived.by(() => {
    const placed = layout.rooms.find((candidate) => candidate.id === editor.selectedRoomId)
    if (placed === undefined) return []
    const number = getRoomNumber(editor.dungeon, editor.selectedRoomId)
    return DIRECTIONS.flatMap((direction) => {
      const preview = previewAddRoom(editor.dungeon, editor.selectedRoomId, direction)
      if (preview.kind === 'none') return []
      const name = DIRECTION_NAMES[direction]
      const label =
        preview.kind === 'create'
          ? `Add room ${name} of room ${number}`
          : `Connect room ${number} to room ${getRoomNumber(editor.dungeon, preview.roomId)}, to the ${name}`
      return [
        { direction, label, connect: preview.kind === 'connect', col: placed.col, row: placed.row },
      ]
    })
  })

  /**
   * Puts keyboard focus on a room's button.
   *
   * @param roomId The room.
   */
  function focusRoom(roomId: string): void {
    frame?.querySelector<HTMLElement>(`[data-room-id="${CSS.escape(roomId)}"]`)?.focus()
  }

  /**
   * Handles keys pressed on a room: arrows move along passageways, Shift with an arrow adds a room,
   * and Home goes to the entrance.
   *
   * @param event The key press.
   */
  function onRoomKeyDown(event: KeyboardEvent): void {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    const direction = ARROW_DIRECTIONS.get(event.key)
    if (direction !== undefined) {
      event.preventDefault()
      if (event.shiftKey) session.addRoom(direction)
      else session.move(direction)
    } else if (event.key === 'Home' && !event.shiftKey) {
      event.preventDefault()
      session.selectEntrance()
    }
  }

  // Remember whether keyboard focus is in the map, so that focus can follow the selection, and can
  // be put back when the button that had it disappears, such as when an added room is undone.
  $effect(() => {
    const onFocusIn = (event: FocusEvent): void => {
      mapHasFocus =
        event.target instanceof Node && frame !== undefined && frame.contains(event.target)
    }
    document.addEventListener('focusin', onFocusIn)
    return () => document.removeEventListener('focusin', onFocusIn)
  })

  $effect(() => {
    const selected = editor.selectedRoomId
    void editor.dungeon
    const changed = selected !== previousSelected
    previousSelected = selected
    void tick().then(() => {
      if (!mapHasFocus) return
      const active = document.activeElement
      const lost = active === null || active === document.body || !frame?.contains(active)
      if (changed || lost) focusRoom(selected)
    })
  })
</script>

<div class="frame" bind:this={frame}>
  <div class="map" role="group" aria-label="Dungeon map" aria-describedby="map-help">
    <div class="canvas" style:--cols={layout.cols} style:--rows={layout.rows}>
      <svg
        class="lines"
        viewBox="0 0 {layout.cols} {layout.rows}"
        aria-hidden="true"
        focusable="false"
      >
        {#each layout.passages as passage (passage.id)}
          <line
            x1={passage.fromCol}
            y1={passage.fromRow}
            x2={passage.toCol}
            y2={passage.toRow}
            vector-effect="non-scaling-stroke"
          />
        {/each}
      </svg>

      {#each layout.rooms as placed (placed.id)}
        {@const description = descriptions.get(placed.id)}
        {@const selected = placed.id === editor.selectedRoomId}
        {#if description}
          <button
            type="button"
            class="room"
            class:selected
            class:entrance={description.number === 1}
            class:unreachable={editor.unreachableRoomIds.has(placed.id)}
            style:--col={placed.col}
            style:--row={placed.row}
            tabindex={selected ? 0 : -1}
            aria-current={selected ? 'true' : undefined}
            aria-label={description.text}
            data-room-id={placed.id}
            onfocus={() => session.select(placed.id)}
            onclick={() => session.select(placed.id)}
            onkeydown={onRoomKeyDown}
          >
            <span class="number">{description.number}</span>
            <span class="title">{description.title}</span>
            {#if description.flags !== ''}
              <span class="flags">{description.flags}</span>
            {/if}
          </button>
        {/if}
      {/each}

      {#each addButtons as add (add.direction)}
        <button
          type="button"
          class="add {add.direction}"
          class:connect={add.connect}
          style:--col={add.col}
          style:--row={add.row}
          aria-label={add.label}
          onclick={() => session.addRoom(add.direction)}
        >
          +
        </button>
      {/each}
    </div>
  </div>
</div>
<p id="map-help" class="help">
  Arrow keys move along passages. Shift with an arrow key adds a room. Home goes to the entrance.
</p>

<style>
  .frame {
    --cell: 9rem;
    --room: 5.5rem;
    overflow: auto;
    max-height: 70vh;
    background: var(--color-surface-sunken);
    border: var(--border-width) solid var(--color-border);
  }

  .canvas {
    position: relative;
    width: calc(var(--cols) * var(--cell));
    height: calc(var(--rows) * var(--cell));
  }

  .lines {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    color: var(--color-border-strong);
  }

  .lines line {
    stroke: currentColor;
    stroke-width: 4px;
  }

  .room {
    position: absolute;
    box-sizing: border-box;
    left: calc(var(--col) * var(--cell) + (var(--cell) - var(--room)) / 2);
    top: calc(var(--row) * var(--cell) + (var(--cell) - var(--room)) / 2);
    width: var(--room);
    height: var(--room);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.15rem;
    padding: var(--space-2);
    overflow: hidden;
    background: var(--color-surface-raised);
    color: var(--color-text);
    border: var(--border-width-strong) solid var(--color-border-strong);
    border-radius: var(--radius);
    font: inherit;
    cursor: pointer;
  }

  .room.entrance {
    border-width: 0.25rem;
    border-style: double;
  }

  .room.unreachable {
    border-style: dashed;
  }

  .room.selected {
    box-shadow: inset 0 0 0 0.25rem var(--color-accent-text);
  }

  .number {
    font-size: var(--font-size-large);
    font-weight: bold;
  }

  .title,
  .flags {
    max-width: 100%;
    font-size: 0.85rem;
    text-align: center;
  }

  .title {
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  .add {
    position: absolute;
    box-sizing: border-box;
    width: 2.75rem;
    height: 2.75rem;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--color-surface-raised);
    color: var(--color-text);
    border: var(--border-width-strong) solid var(--color-border-strong);
    border-radius: 50%;
    font: inherit;
    font-size: 1.5rem;
    line-height: 1;
    cursor: pointer;
    transform: translate(-50%, -50%);
  }

  .add.connect {
    border-style: dashed;
  }

  .add.N {
    left: calc((var(--col) + 0.5) * var(--cell));
    top: calc(var(--row) * var(--cell));
  }

  .add.E {
    left: calc((var(--col) + 1) * var(--cell));
    top: calc((var(--row) + 0.5) * var(--cell));
  }

  .add.S {
    left: calc((var(--col) + 0.5) * var(--cell));
    top: calc((var(--row) + 1) * var(--cell));
  }

  .add.W {
    left: calc(var(--col) * var(--cell));
    top: calc((var(--row) + 0.5) * var(--cell));
  }

  .help {
    margin: var(--space-2) 0 0;
    color: var(--color-text-muted);
  }
</style>
