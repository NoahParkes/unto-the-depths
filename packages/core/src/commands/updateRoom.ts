import type { Dungeon } from '../schema/dungeon'
import type { Id } from '../schema/primitives'
import { RoomSchema, type Room } from '../schema/room'
import { applyPatch, type Patch } from '../util/records'
import { assertSchema } from '../validation/assertSchema'
import { withUpdatedRoom } from './helpers'

/**
 * The fields of a room that can be edited directly. The room's ID, position and features
 * have their own commands, so they cannot be changed through a patch.
 */
export const ROOM_EDITABLE_FIELDS = ['title', 'description', 'dark'] as const

/**
 * New values for the directly editable fields of a room. Fields that are left out stay as they are.
 */
export type RoomPatch = Patch<Room, (typeof ROOM_EDITABLE_FIELDS)[number]>

/**
 * Changes a room's title, description or darkness. Anything else in the patch is ignored.
 *
 * @param dungeon The dungeon to change. It is not modified.
 * @param roomId The room to edit.
 * @param patch The new values.
 * @returns The updated dungeon, which is the very same object as the input when nothing changed.
 * @throws {RangeError} If there is no room with the given ID.
 */
export function updateRoom(dungeon: Dungeon, roomId: Id, patch: RoomPatch): Dungeon {
  return withUpdatedRoom(dungeon, roomId, (room) => {
    const updated = applyPatch(room, patch, ROOM_EDITABLE_FIELDS)
    if (updated !== room) assertSchema(RoomSchema, updated, 'room')
    return updated
  })
}
