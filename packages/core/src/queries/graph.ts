import type { Dungeon } from '../schema/dungeon'
import type { Id } from '../schema/primitives'
import { getOwn } from '../util/records'

/**
 * Records that two rooms are joined, in both directions.
 *
 * @param neighbours The table of neighbours to update.
 * @param roomA One room's ID.
 * @param roomB The other room's ID.
 */
function addNeighbours(neighbours: Map<Id, Id[]>, roomA: Id, roomB: Id): void {
  neighbours.set(roomA, [...(neighbours.get(roomA) ?? []), roomB])
  neighbours.set(roomB, [...(neighbours.get(roomB) ?? []), roomA])
}

/**
 * Finds the rooms that cannot be reached from the entrance by following passageways.
 * Nothing is reported when the entrance does not exist, since the room order check reports that.
 *
 * @param dungeon The dungeon to search.
 * @returns The IDs of the rooms with no route from the entrance, in table order.
 */
export function findUnreachableRoomIds(dungeon: Dungeon): Id[] {
  const entrance = dungeon.roomOrder[0]
  if (entrance === undefined || getOwn(dungeon.rooms, entrance) === undefined) return []

  const neighbours = new Map<Id, Id[]>()
  for (const passage of Object.values(dungeon.passageways)) {
    const [first, second] = passage.ends
    addNeighbours(neighbours, first.roomId, second.roomId)
  }

  const reached = new Set([entrance])
  const queue = [entrance]
  // An array iterator also visits items appended during the loop, which makes this a breadth-first search.
  for (const current of queue) {
    for (const next of neighbours.get(current) ?? []) {
      if (!reached.has(next)) {
        reached.add(next)
        queue.push(next)
      }
    }
  }

  return Object.keys(dungeon.rooms).filter((roomId) => !reached.has(roomId))
}
