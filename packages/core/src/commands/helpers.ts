import type { Dungeon } from '../schema/dungeon'
import type { Passageway } from '../schema/passageway'
import type { Room } from '../schema/room'
import type { Id } from '../schema/primitives'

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
