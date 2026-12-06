import { createBlankPassageway, createBlankRoom } from '../factories'
import { cellKey, step, type Cell, type Direction } from '../grid'
import {
  findPassageBetween,
  findPassageCrossingCell,
  indexRoomsByCell,
  requireRoom,
} from '../queries/rooms'
import type { Dungeon } from '../schema/dungeon'
import type { Id } from '../schema/primitives'
import type { CommandContext } from './context'
import { withPassageway, withRoom } from './helpers'

/**
 * What stopped a move.
 *
 * @argument type `room` if a room lies between the start and the target, because a passageway
 * cannot skip a room, or `passage` if the new room would sit on the path of an existing passageway.
 * @argument id The ID of that room or passageway.
 */
export interface Blocker {
  readonly type: 'room' | 'passage'
  readonly id: Id
}

/**
 * What {@link addRoomInDirection} did. In every case `roomId` is the room the user should end up on.
 *
 * - `created`: the target cell was empty, so a new room and a passageway to it were added.
 * - `connected`: the target cell held an unconnected room, so only a passageway to it was added.
 * - `exists`: the target cell held a room that was already connected, so nothing changed.
 * - `blocked`: nothing changed, because something is in the way. The selection stays on the starting room.
 */
export type AddRoomOutcome =
  | { readonly kind: 'created'; readonly roomId: Id; readonly passageId: Id }
  | { readonly kind: 'connected'; readonly roomId: Id; readonly passageId: Id }
  | { readonly kind: 'exists'; readonly roomId: Id }
  | { readonly kind: 'blocked'; readonly roomId: Id; readonly blockedBy: Blocker }

/**
 * The result of adding a room in a direction.
 *
 * @argument dungeon The updated dungeon. This is the very same object as the input when nothing changed.
 * @argument outcome What happened, and which room to select next.
 */
export interface AddRoomResult {
  readonly dungeon: Dungeon
  readonly outcome: AddRoomOutcome
}

/**
 * Builds the result for a move that something is blocking.
 *
 * @param dungeon The unchanged dungeon.
 * @param roomId The room the move started from.
 * @param blockedBy What is in the way.
 * @returns A result with a `blocked` outcome.
 */
function blocked(dungeon: Dungeon, roomId: Id, blockedBy: Blocker): AddRoomResult {
  return { dungeon, outcome: { kind: 'blocked', roomId, blockedBy } }
}

/**
 * Adds a room in a direction from an existing one, or connects to the room already there. A passageway
 * runs in a straight line and may cross empty cells, but it never skips a room and a new room is never
 * placed on top of an existing one or on a passageway's path. When a room is created, its ID is
 * generated before the passageway's. Nothing is generated when the move is blocked.
 *
 * @param context The services the command depends on.
 * @param dungeon The dungeon to change. It is not modified.
 * @param fromRoomId The room to add from.
 * @param direction Which way to go from that room.
 * @param distance How many cells away the target is, a whole number of at least 1.
 * @returns The updated dungeon and what happened.
 * @throws {RangeError} If there is no room with the given ID, or the distance is not a whole number of at least 1.
 */
export function addRoomInDirection(
  context: CommandContext,
  dungeon: Dungeon,
  fromRoomId: Id,
  direction: Direction,
  distance = 1,
): AddRoomResult {
  if (!Number.isInteger(distance) || distance < 1) {
    throw new RangeError(`Distance must be a whole number of at least 1, received ${distance}`)
  }
  const from = requireRoom(dungeon, fromRoomId)
  const rooms = indexRoomsByCell(dungeon)

  const path: Cell[] = []
  let cell = from.cell
  for (let travelled = 0; travelled < distance; travelled++) {
    cell = step(cell, direction)
    path.push(cell)
  }
  const targetCell = cell

  for (const between of path.slice(0, -1)) {
    const blocker = rooms.get(cellKey(between))
    if (blocker !== undefined) return blocked(dungeon, from.id, { type: 'room', id: blocker.id })
  }

  const occupant = rooms.get(cellKey(targetCell))
  if (occupant !== undefined) {
    if (findPassageBetween(dungeon, from.id, occupant.id) !== undefined) {
      return { dungeon, outcome: { kind: 'exists', roomId: occupant.id } }
    }
    const passage = createBlankPassageway(context.newId(), from.id, occupant.id)
    return {
      dungeon: withPassageway(dungeon, passage),
      outcome: { kind: 'connected', roomId: occupant.id, passageId: passage.id },
    }
  }

  const crossing = findPassageCrossingCell(dungeon, targetCell)
  if (crossing !== undefined) return blocked(dungeon, from.id, { type: 'passage', id: crossing.id })

  const room = createBlankRoom(context.newId(), targetCell)
  const passage = createBlankPassageway(context.newId(), from.id, room.id)
  return {
    dungeon: withPassageway(withRoom(dungeon, room), passage),
    outcome: { kind: 'created', roomId: room.id, passageId: passage.id },
  }
}
