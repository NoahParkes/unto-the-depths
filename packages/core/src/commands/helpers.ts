import type { Dungeon, SpecialRule } from '../schema/dungeon'
import type { Passageway } from '../schema/passageway'
import type { Room } from '../schema/room'
import type { Id } from '../schema/primitives'
import { omitKeys } from '../util/records'
import { findPassagesOfRoom, requirePassageway, requireRoom } from '../queries/rooms'
import type { Feature } from '../schema/feature'
import type { Part } from '../schema/part'
import { updateById } from '../util/collections'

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

/**
 * Returns a copy of the dungeon with one room replaced by the result of an update function.
 * Everything else is shared with the original, and the original is not modified. When the function
 * returns the room it was given, the original dungeon is returned as it is.
 *
 * @param dungeon The dungeon to change.
 * @param roomId The room to update.
 * @param update Produces the new version of the room from the current one. It must not modify the room.
 * @returns The updated dungeon.
 * @throws {RangeError} If there is no room with the given ID.
 */
export function withUpdatedRoom(
  dungeon: Dungeon,
  roomId: Id,
  update: (room: Room) => Room,
): Dungeon {
  const room = requireRoom(dungeon, roomId)
  const updated = update(room)
  if (updated === room) return dungeon
  return { ...dungeon, rooms: { ...dungeon.rooms, [roomId]: updated } }
}

/**
 * Returns a copy of the dungeon with one room's feature list replaced by the result of an update
 * function. Everything else is shared with the original, and the original is not modified. When the
 * function returns the list it was given, the original dungeon is returned as it is.
 *
 * @param dungeon The dungeon to change.
 * @param roomId The room whose features to update.
 * @param update Produces the new feature list from the current one. It must not modify the list.
 * @returns The updated dungeon.
 * @throws {RangeError} If there is no room with the given ID.
 */
export function withRoomFeatures(
  dungeon: Dungeon,
  roomId: Id,
  update: (features: Feature[]) => Feature[],
): Dungeon {
  return withUpdatedRoom(dungeon, roomId, (room) => {
    const features = update(room.features)
    return features === room.features ? room : { ...room, features }
  })
}

/**
 * Returns a copy of the dungeon with one feature's part list replaced by the result of an update
 * function. Everything else is shared with the original, and the original is not modified. When the
 * function returns the list it was given, the original dungeon is returned as it is.
 *
 * @param dungeon The dungeon to change.
 * @param roomId The room the feature is in.
 * @param featureId The feature whose parts to update.
 * @param update Produces the new part list from the current one. It must not modify the list.
 * @returns The updated dungeon.
 * @throws {RangeError} If the room or feature does not exist.
 */
export function withFeatureParts(
  dungeon: Dungeon,
  roomId: Id,
  featureId: Id,
  update: (parts: Part[]) => Part[],
): Dungeon {
  return withRoomFeatures(dungeon, roomId, (features) =>
    updateById(
      features,
      featureId,
      (feature) => {
        const parts = update(feature.parts)
        return parts === feature.parts ? feature : { ...feature, parts }
      },
      'feature',
    ),
  )
}

/**
 * Returns a copy of the dungeon with one passageway replaced by the result of an update function.
 * Everything else is shared with the original, and the original is not modified. When the function
 * returns the passageway it was given, the original dungeon is returned as it is.
 *
 * @param dungeon The dungeon to change.
 * @param passageId The passageway to update.
 * @param update Produces the new version of the passageway from the current one. It must not modify it.
 * @returns The updated dungeon.
 * @throws {RangeError} If there is no passageway with the given ID.
 */
export function withUpdatedPassageway(
  dungeon: Dungeon,
  passageId: Id,
  update: (passage: Passageway) => Passageway,
): Dungeon {
  const passage = requirePassageway(dungeon, passageId)
  const updated = update(passage)
  if (updated === passage) return dungeon
  return { ...dungeon, passageways: { ...dungeon.passageways, [passageId]: updated } }
}

/**
 * Returns a copy of the dungeon with its list of special rules replaced by the result of an update
 * function. Everything else is shared with the original, and the original is not modified. When the
 * function returns the list it was given, the original dungeon is returned as it is.
 *
 * @param dungeon The dungeon to change.
 * @param update Produces the new list from the current one. It must not modify the list.
 * @returns The updated dungeon.
 */
export function withSpecialRules(
  dungeon: Dungeon,
  update: (rules: SpecialRule[]) => SpecialRule[],
): Dungeon {
  const specialRules = update(dungeon.overview.specialRules)
  if (specialRules === dungeon.overview.specialRules) return dungeon
  return { ...dungeon, overview: { ...dungeon.overview, specialRules } }
}
