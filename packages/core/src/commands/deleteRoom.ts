import { findUnreachableRoomIds } from '../queries/graph'
import { findPassagesOfRoom, getRoomIdAtNumber, getRoomNumber } from '../queries/rooms'
import type { Dungeon } from '../schema/dungeon'
import type { Id } from '../schema/primitives'
import { withoutRoom } from './helpers'

/**
 * What {@link deleteRoom} did.
 *
 * - `rejected`: the room is the only one in the dungeon, which must always keep at least one room.
 * - `deleted`: the room and its passageways were removed and the rooms above it were renumbered.
 *
 * For `deleted`, `entranceChanged` is true when room 1 was deleted, because the next room becomes
 * the entrance. `selectRoomId` is the room that now has the deleted room's number, or the new last
 * room if the deleted one was last. `unreachableRoomIds` lists rooms that can no longer be reached
 * from the entrance, so the interface can warn the user.
 */
export type DeleteRoomOutcome =
  | { readonly kind: 'rejected'; readonly roomId: Id; readonly reason: 'last-room' }
  | {
      readonly kind: 'deleted'
      readonly roomId: Id
      readonly previousNumber: number
      readonly removedPassageIds: readonly Id[]
      readonly entranceChanged: boolean
      readonly selectRoomId: Id
      readonly unreachableRoomIds: readonly Id[]
    }

/**
 * The result of deleting a room.
 *
 * @argument dungeon The updated dungeon. This is the very same object as the input when nothing changed.
 * @argument outcome What happened, for the interface to report to the user.
 */
export interface DeleteRoomResult {
  readonly dungeon: Dungeon
  readonly outcome: DeleteRoomOutcome
}

/**
 * Deletes a room together with every passageway attached to it. Rooms numbered above it shift down
 * by one. The only room in a dungeon cannot be deleted.
 *
 * @param dungeon The dungeon to change. It is not modified.
 * @param roomId The room to delete.
 * @returns The updated dungeon and what happened.
 * @throws {RangeError} If the room is not in the dungeon.
 */
export function deleteRoom(dungeon: Dungeon, roomId: Id): DeleteRoomResult {
  const previousNumber = getRoomNumber(dungeon, roomId)

  if (dungeon.roomOrder.length === 1) {
    return { dungeon, outcome: { kind: 'rejected', roomId, reason: 'last-room' } }
  }

  const removedPassageIds = findPassagesOfRoom(dungeon, roomId).map((passage) => passage.id)
  const updated = withoutRoom(dungeon, roomId)
  const selectNumber = Math.min(previousNumber, updated.roomOrder.length)

  return {
    dungeon: updated,
    outcome: {
      kind: 'deleted',
      roomId,
      previousNumber,
      removedPassageIds,
      entranceChanged: previousNumber === 1,
      selectRoomId: getRoomIdAtNumber(updated, selectNumber),
      unreachableRoomIds: findUnreachableRoomIds(updated),
    },
  }
}
