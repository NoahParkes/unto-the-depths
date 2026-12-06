import { cellKey, cellsBetween, cellsEqual, type Cell } from '../grid'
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

/**
 * Returns a room's number, which is its position in the room order counting from 1.
 *
 * @param dungeon The dungeon to read.
 * @param roomId The room's ID.
 * @returns The room's number, where 1 is the entrance.
 * @throws {RangeError} If the room is not in the room order.
 */
export function getRoomNumber(dungeon: Dungeon, roomId: Id): number {
  const index = dungeon.roomOrder.indexOf(roomId)
  if (index === -1) throw new RangeError(`Room '${roomId}' is not in the room order`)
  return index + 1
}

/**
 * Returns the ID of the room that has a given number.
 *
 * @param dungeon The dungeon to read.
 * @param roomNumber The room number, counting from 1.
 * @returns The ID of the room with that number.
 * @throws {RangeError} If the number is not a whole number from 1 to the number of rooms.
 */
export function getRoomIdAtNumber(dungeon: Dungeon, roomNumber: number): Id {
  const roomId = Number.isInteger(roomNumber) ? dungeon.roomOrder[roomNumber - 1] : undefined
  if (roomId === undefined) throw new RangeError(`There is no room number ${roomNumber}`)
  return roomId
}

/**
 * Looks up a passageway that must exist.
 *
 * @param dungeon The dungeon to search.
 * @param passageId The ID of the passageway.
 * @returns The passageway.
 * @throws {RangeError} If there is no passageway with that ID.
 */
export function requirePassageway(dungeon: Dungeon, passageId: Id): Passageway {
  const passage = getOwn(dungeon.passageways, passageId)
  if (passage === undefined) throw new RangeError(`Unknown passageway '${passageId}'`)
  return passage
}

/**
 * Finds every passageway attached to a room.
 *
 * @param dungeon The dungeon to search.
 * @param roomId The room's ID.
 * @returns The passageways with an end in that room, in table order. Empty if there are none.
 */
export function findPassagesOfRoom(dungeon: Dungeon, roomId: Id): Passageway[] {
  return Object.values(dungeon.passageways).filter((passage) => passageConnects(passage, roomId))
}

/**
 * Builds a lookup from grid cells to the rooms in them, which is quicker than searching when many
 * cells are checked. If rooms share a cell, which validation reports, the last one listed is kept.
 *
 * @param dungeon The dungeon to read.
 * @returns A map from {@link cellKey} strings to rooms.
 */
export function indexRoomsByCell(dungeon: Dungeon): Map<string, Room> {
  return new Map(
    Object.values(dungeon.rooms).map((room): [string, Room] => [cellKey(room.cell), room]),
  )
}

/**
 * Finds the nearest room strictly between two cells on a straight line. A passageway between the
 * two cells would have to pass through it.
 *
 * @param rooms A lookup built by {@link indexRoomsByCell}.
 * @param from The starting cell.
 * @param to The target cell.
 * @returns The nearest room to the starting cell on the way, or undefined if the way is clear or the cells are not on a line.
 */
export function findRoomBetween(
  rooms: ReadonlyMap<string, Room>,
  from: Cell,
  to: Cell,
): Room | undefined {
  for (const cell of cellsBetween(from, to)) {
    const room = rooms.get(cellKey(cell))
    if (room !== undefined) return room
  }
  return undefined
}

/**
 * Finds a passageway that runs through a cell between its two rooms. The cells of the rooms at its
 * ends do not count.
 *
 * @param dungeon The dungeon to search.
 * @param cell The cell to look at.
 * @returns The first such passageway, or undefined if none crosses the cell.
 */
export function findPassageCrossingCell(dungeon: Dungeon, cell: Cell): Passageway | undefined {
  return Object.values(dungeon.passageways).find((passage) => {
    const first = getOwn(dungeon.rooms, passage.ends[0].roomId)
    const second = getOwn(dungeon.rooms, passage.ends[1].roomId)
    return (
      first !== undefined &&
      second !== undefined &&
      cellsBetween(first.cell, second.cell).some((between) => cellsEqual(between, cell))
    )
  })
}
