import type { Dungeon } from '../schema/dungeon'
import type { Passageway } from '../schema/passageway'
import type { Room } from '../schema/room'
import type { Id } from '../schema/primitives'
import { omitKeys } from '../util/records'
import { findPassagesOfRoom } from '../queries/rooms'

/**
 * Returns a copy of the dungeon with a room added, numbered last. Everything else is shared
 * with the original, and the original is not modified.
 *
 * @param dungeon The dungeon to add to.
 * @param room The room to add.
 * @returns The updated dungeon.
 */
export function withRoom(dungeon: Dungeon, room: Room): Dungeon {
  return {
    ...dungeon,
    roomOrder: [...dungeon.roomOrder, room.id],
    rooms: { ...dungeon.rooms, [room.id]: room },
  }
}

/**
 * Returns a copy of the dungeon with a passageway added. Everything else is shared
 * with the original, and the original is not modified.
 *
 * @param dungeon The dungeon to add to.
 * @param passage The passageway to add.
 * @returns The updated dungeon.
 */
export function withPassageway(dungeon: Dungeon, passage: Passageway): Dungeon {
  return { ...dungeon, passageways: { ...dungeon.passageways, [passage.id]: passage } }
}

/**
 * Returns a copy of the dungeon with a new room order, which renumbers the rooms. Everything else
 * is shared with the original, and the original is not modified.
 *
 * @param dungeon The dungeon to change.
 * @param roomOrder The room IDs in their new number order.
 * @returns The updated dungeon.
 */
export function withRoomOrder(dungeon: Dungeon, roomOrder: readonly Id[]): Dungeon {
  return { ...dungeon, roomOrder: [...roomOrder] }
}

/**
 * Returns a copy of the dungeon without a room, without every passageway attached to it, and with
 * the rooms numbered above it shifted down by one. Everything else is shared with the original,
 * and the original is not modified. Passageways are expected to be stored under their own IDs.
 *
 * @param dungeon The dungeon to change.
 * @param roomId The room to remove.
 * @returns The updated dungeon.
 */
export function withoutRoom(dungeon: Dungeon, roomId: Id): Dungeon {
  const passageIds = findPassagesOfRoom(dungeon, roomId).map((passage) => passage.id)
  return {
    ...dungeon,
    roomOrder: dungeon.roomOrder.filter((id) => id !== roomId),
    rooms: omitKeys(dungeon.rooms, [roomId]),
    passageways: omitKeys(dungeon.passageways, passageIds),
  }
}

/**
 * Returns a copy of the dungeon without a passageway. Everything else is shared with the original,
 * and the original is not modified.
 *
 * @param dungeon The dungeon to change.
 * @param passageId The passageway to remove.
 * @returns The updated dungeon.
 */
export function withoutPassageway(dungeon: Dungeon, passageId: Id): Dungeon {
  return { ...dungeon, passageways: omitKeys(dungeon.passageways, [passageId]) }
}
