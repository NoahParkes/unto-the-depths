import type { Cell } from '../grid'
import type { Dungeon } from '../schema/dungeon'
import type { Passageway } from '../schema/passageway'
import type { Room } from '../schema/room'
import { CURRENT_SCHEMA_VERSION } from '../schema/version'
import { createBlankOverview, createBlankRoom } from '../factories'

/**
 * Builds an unlit room with no features, which differs from a real blank room, which is lit.
 *
 * @param id The room's ID.
 * @param cell The room's position on the grid.
 * @param overrides Any fields to replace.
 * @returns A room fixture.
 */
export function createRoomFixture(id: string, cell: Cell, overrides: Partial<Room> = {}): Room {
  return { ...createBlankRoom(id, cell), dark: true, ...overrides }
}

/**
 * Builds a passageway with empty signs at both ends.
 *
 * @param id The passageway's ID.
 * @param roomA The room at the first end.
 * @param roomB The room at the second end.
 * @returns A passageway fixture.
 */
export function createPassageFixture(id: string, roomA: string, roomB: string): Passageway {
  return {
    id,
    ends: [
      { roomId: roomA, sign: { text: '', hints: [] } },
      { roomId: roomB, sign: { text: '', hints: [] } },
    ],
  }
}

/**
 * Builds a valid two-room dungeon. A new object is returned on every call, so tests can change it freely.
 *
 * @returns A dungeon with rooms `r1` and `r2` joined by passageway `p1`.
 */
export function createDungeonFixture(): Dungeon {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    id: 'd1',
    title: 'Fixture Dungeon',
    hostilityTier: 0,
    overview: createBlankOverview(),
    roomOrder: ['r1', 'r2'],
    rooms: {
      r1: createRoomFixture('r1', { col: 0, row: 0 }),
      r2: createRoomFixture('r2', { col: 0, row: -1 }),
    },
    passageways: { p1: createPassageFixture('p1', 'r1', 'r2') },
  }
}
