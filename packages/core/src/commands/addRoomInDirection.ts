import { createBlankPassageway, createBlankRoom } from '../factories'
import { step, type Direction } from '../grid'
import { findPassageBetween, findRoomAtCell, requireRoom } from '../queries/rooms'
import type { Dungeon } from '../schema/dungeon'
import type { Id } from '../schema/primitives'
import type { CommandContext } from './context'
import { withPassageway, withRoom } from './helpers'

/**
 * What {@link addRoomInDirection} did. In every case `roomId` is the room the user should end up on.
 *
 * - `created`: the cell was empty, so a new room and a passageway to it were added.
 * - `connected`: the cell held an unconnected room, so only a passageway to it was added.
 * - `exists`: the cell held a room that was already connected, so nothing changed.
 */
export type AddRoomOutcome =
  | { readonly kind: 'created'; readonly roomId: Id; readonly passageId: Id }
  | { readonly kind: 'connected'; readonly roomId: Id; readonly passageId: Id }
  | { readonly kind: 'exists'; readonly roomId: Id }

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
 * Adds a room next to an existing one, or connects to the room already there. A new room is never
 * placed on top of an existing one: if the target cell is occupied, a passageway to the occupant
 * is created instead. When a room is created, its ID is generated before the passageway's.
 *
 * @param context The services the command depends on.
 * @param dungeon The dungeon to change. It is not modified.
 * @param fromRoomId The room to add from.
 * @param direction Which way to go from that room.
 * @returns The updated dungeon and what happened.
 * @throws {RangeError} If there is no room with the given ID.
 */
export function addRoomInDirection(
  context: CommandContext,
  dungeon: Dungeon,
  fromRoomId: Id,
  direction: Direction,
): AddRoomResult {
  const from = requireRoom(dungeon, fromRoomId)
  const targetCell = step(from.cell, direction)
  const neighbour = findRoomAtCell(dungeon, targetCell)

  if (neighbour === undefined) {
    const room = createBlankRoom(context.newId(), targetCell)
    const passage = createBlankPassageway(context.newId(), from.id, room.id)
    return {
      dungeon: withPassageway(withRoom(dungeon, room), passage),
      outcome: { kind: 'created', roomId: room.id, passageId: passage.id },
    }
  }

  if (findPassageBetween(dungeon, from.id, neighbour.id) !== undefined) {
    return { dungeon, outcome: { kind: 'exists', roomId: neighbour.id } }
  }

  const passage = createBlankPassageway(context.newId(), from.id, neighbour.id)
  return {
    dungeon: withPassageway(dungeon, passage),
    outcome: { kind: 'connected', roomId: neighbour.id, passageId: passage.id },
  }
}
