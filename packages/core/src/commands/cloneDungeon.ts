import type { IdGenerator } from '../ids'
import { requireRoom } from '../queries/rooms'
import type { Dungeon } from '../schema/dungeon'
import type { Passageway } from '../schema/passageway'
import type { Id } from '../schema/primitives'
import type { Room } from '../schema/room'

/**
 * Looks up the new ID of a room.
 *
 * @param ids The map from old room IDs to new ones.
 * @param oldId The old room ID.
 * @returns The new ID.
 * @throws {RangeError} If the old ID is not in the map, which means the dungeon refers to a room that does not exist.
 */
function lookupNewId(ids: ReadonlyMap<Id, Id>, oldId: Id): Id {
  const newId = ids.get(oldId)
  if (newId === undefined) throw new RangeError(`Unknown room '${oldId}'`)
  return newId
}

/**
 * Copies a room under a new ID, giving each of its features and their parts new IDs too.
 *
 * @param room The room to copy.
 * @param id The room's new ID.
 * @param newId Produces IDs. Each feature's ID is taken before the IDs of its parts.
 * @returns The copy.
 */
function cloneRoom(room: Room, id: Id, newId: IdGenerator): Room {
  return {
    ...room,
    id,
    features: room.features.map((feature) => ({
      ...feature,
      id: newId(),
      parts: feature.parts.map((part) => ({ ...part, id: newId() })),
    })),
  }
}

/**
 * Copies a dungeon, giving every entity in it a new ID: the dungeon, its rooms, features, parts,
 * passageways and special rules. Everything else is shared with the original, which is not modified.
 * The title is kept, so the caller can mark the copy as it likes.
 *
 * IDs are taken in a fixed order: the dungeon, then every room in number order, then for each room in
 * number order its features and their parts, then the passageways, then the special rules.
 *
 * @param dungeon The dungeon to copy, which is expected to be valid.
 * @param newId Produces the new IDs.
 * @returns The copy, which is valid whenever the original was.
 * @throws {RangeError} If a passageway or the room order refers to a room that does not exist.
 */
export function cloneWithNewIds(dungeon: Dungeon, newId: IdGenerator): Dungeon {
  const id = newId()
  const roomIds = new Map<Id, Id>(dungeon.roomOrder.map((oldId): [Id, Id] => [oldId, newId()]))

  const rooms = dungeon.roomOrder.map((oldId): [Id, Room] => {
    const roomId = lookupNewId(roomIds, oldId)
    return [roomId, cloneRoom(requireRoom(dungeon, oldId), roomId, newId)]
  })

  const passageways = Object.values(dungeon.passageways).map((passage): [Id, Passageway] => {
    const passageId = newId()
    return [
      passageId,
      {
        id: passageId,
        ends: [
          { ...passage.ends[0], roomId: lookupNewId(roomIds, passage.ends[0].roomId) },
          { ...passage.ends[1], roomId: lookupNewId(roomIds, passage.ends[1].roomId) },
        ],
      },
    ]
  })

  return {
    ...dungeon,
    id,
    overview: {
      ...dungeon.overview,
      specialRules: dungeon.overview.specialRules.map((rule) => ({ ...rule, id: newId() })),
    },
    roomOrder: dungeon.roomOrder.map((oldId) => lookupNewId(roomIds, oldId)),
    rooms: Object.fromEntries(rooms),
    passageways: Object.fromEntries(passageways),
  }
}
