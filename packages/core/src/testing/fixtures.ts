import type { Cell } from '../grid'
import type { Dungeon } from '../schema/dungeon'
import type { Passageway } from '../schema/passageway'
import type { Room } from '../schema/room'
import { CURRENT_SCHEMA_VERSION } from '../schema/version'
import { createBlankOverview, createBlankPassageway, createBlankRoom } from '../factories'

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
  return createBlankPassageway(id, roomA, roomB)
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

/**
 * Builds a valid dungeon of rooms in a straight row, each joined to the next by a passageway.
 * Rooms are `r1` to `rN` in number order, from west to east, and passageways are `p1` to `pN-1`.
 * A new object is returned on every call.
 *
 * @param count The number of rooms, at least 1.
 * @returns A dungeon fixture.
 */
export function createRowDungeonFixture(count: number): Dungeon {
  const ids = Array.from({ length: count }, (_, index) => `r${index + 1}`)
  const rooms = ids.map((id, index) => createRoomFixture(id, { col: index, row: 0 }))
  const passages = ids.flatMap((id, index) => {
    const next = ids[index + 1]
    return next === undefined ? [] : [createPassageFixture(`p${index + 1}`, id, next)]
  })

  return {
    ...createDungeonFixture(),
    roomOrder: ids,
    rooms: Object.fromEntries(rooms.map((room) => [room.id, room])),
    passageways: Object.fromEntries(passages.map((passage) => [passage.id, passage])),
  }
}

/**
 * Builds a valid dungeon whose third room, `r3`, is not connected to anything.
 * A new object is returned on every call.
 *
 * @returns A dungeon fixture with rooms `r1` and `r2` joined by `p1`, and a loose room `r3`.
 */
export function createLooseRoomDungeonFixture(): Dungeon {
  const dungeon = createDungeonFixture()
  return {
    ...dungeon,
    roomOrder: [...dungeon.roomOrder, 'r3'],
    rooms: { ...dungeon.rooms, r3: createRoomFixture('r3', { col: 5, row: 5 }) },
  }
}

/**
 * Builds a valid two-room dungeon whose first room, `r1`, holds three features: a detail `fa` with
 * three parts, a room trap `fb` with two parts and an encounter `fc` with none. A new object is
 * returned on every call.
 *
 * @returns A dungeon fixture. Parts are `pa1` to `pa3` and `pb1` to `pb2`.
 */
export function createFeatureDungeonFixture(): Dungeon {
  const dungeon = createRowDungeonFixture(2)
  dungeon.rooms['r1'] = createRoomFixture(
    'r1',
    { col: 0, row: 0 },
    {
      features: [
        {
          id: 'fa',
          kind: 'detail',
          title: 'Chest',
          text: 'A chest.',
          trapped: false,
          parts: [
            { id: 'pa1', kind: 'note', text: 'Locked.' },
            { id: 'pa2', kind: 'item', name: 'torch', text: 'd6', value: 1 },
            {
              id: 'pa3',
              kind: 'check',
              check: { ability: 'AGILITY', skill: 'STEALTH', target: 14, tags: [] },
            },
          ],
        },
        {
          id: 'fb',
          kind: 'roomTrap',
          title: 'Boiler',
          text: 'It rattles.',
          hidden: 2,
          parts: [
            {
              id: 'pb1',
              kind: 'trigger',
              text: 'Steam fills the room.',
              check: { ability: 'AGILITY', skill: 'ACROBATICS', tags: [] },
            },
            { id: 'pb2', kind: 'effect', text: 'Take 1d4 damage.' },
          ],
        },
        {
          id: 'fc',
          kind: 'encounter',
          title: 'Crocodiles',
          text: 'Lounging in the dark.',
          creatures: [{ name: 'Sickly Crocodile', count: 2 }],
          parts: [],
        },
      ],
    },
  )
  return dungeon
}
