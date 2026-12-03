import { cellsEqual, type Cell } from '../grid'
import type { Dungeon } from '../schema/dungeon'
import { passageConnects, type Passageway } from '../schema/passageway'
import type { Id } from '../schema/primitives'
import type { Room } from '../schema/room'
import { getOwn } from '../util/records'

/**
 * Returns the ID of the entrance room, which is always the first room in the room order.
 *
 * @param dungeon The dungeon to read.
 * @returns The entrance room's ID.
 * @throws {RangeError} If the dungeon has no rooms.
 */
export function getEntranceId(dungeon: Dungeon): Id {
  const [entrance] = dungeon.roomOrder
  if (entrance === undefined) throw new RangeError('The dungeon has no rooms')
  return entrance
}

/**
 * Looks up a room that must exist.
 *
 * @param dungeon The dungeon to search.
 * @param roomId The ID of the room.
 * @returns The room.
 * @throws {RangeError} If there is no room with that ID.
 */
export function requireRoom(dungeon: Dungeon, roomId: Id): Room {
  const room = getOwn(dungeon.rooms, roomId)
  if (room === undefined) throw new RangeError(`Unknown room '${roomId}'`)
  return room
}

/**
 * Finds the room that occupies a grid cell.
 *
 * @param dungeon The dungeon to search.
 * @param cell The cell to look at.
 * @returns The room in that cell, or undefined if the cell is empty.
 */
export function findRoomAtCell(dungeon: Dungeon, cell: Cell): Room | undefined {
  return Object.values(dungeon.rooms).find((room) => cellsEqual(room.cell, cell))
}

/**
 * Finds the passageway that joins two rooms, whichever way round they are given.
 *
 * @param dungeon The dungeon to search.
 * @param roomA One room's ID.
 * @param roomB The other room's ID.
 * @returns The passageway joining them, or undefined if they are not directly connected.
 */
export function findPassageBetween(dungeon: Dungeon, roomA: Id, roomB: Id): Passageway | undefined {
  return Object.values(dungeon.passageways).find(
    (passage) => passageConnects(passage, roomA) && passageConnects(passage, roomB),
  )
}
