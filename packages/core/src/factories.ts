import type { Cell } from './grid'
import type { Overview } from './schema/dungeon'
import type { Id } from './schema/primitives'
import type { Room } from './schema/room'

/**
 * Creates an empty room: lit, with no text and no features.
 *
 * @param id The new room's ID.
 * @param cell The grid cell the room occupies.
 * @returns A new room.
 */
export function createBlankRoom(id: Id, cell: Cell): Room {
  return { id, title: '', description: '', dark: false, cell, features: [] }
}

/**
 * Creates an empty dungeon overview. A new object is returned on every call.
 *
 * @returns An overview with no text and no special rules.
 */
export function createBlankOverview(): Overview {
  return { premise: '', adapting: '', specialRules: [] }
}
