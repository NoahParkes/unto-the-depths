import { describe, expect, it } from 'vitest'
import { getEntranceId } from '../queries/rooms'
import { createLooseRoomDungeonFixture, createRowDungeonFixture } from '../testing/fixtures'
import { deepFreeze } from '../testing/freeze'
import { codesOf } from '../testing/issues'
import { validateDungeon } from '../validation/validate'
import { deleteRoom } from './deleteRoom'

/**
 * Creates a frozen dungeon of five rooms in a row, `r1` to `r5`, joined by `p1` to `p4`.
 * Freezing means any attempt by a command to modify it throws.
 *
 * @returns The dungeon.
 */
function createStart() {
  return deepFreeze(createRowDungeonFixture(5))
}

describe('deleteRoom', () => {
  it('removes a middle room and its passageways, renumbers the rooms above it and reports cut-off rooms', () => {
    const { dungeon, outcome } = deleteRoom(createStart(), 'r3')

    expect(dungeon.roomOrder).toEqual(['r1', 'r2', 'r4', 'r5'])
    expect(Object.keys(dungeon.rooms)).toEqual(['r1', 'r2', 'r4', 'r5'])
    expect(Object.keys(dungeon.passageways)).toEqual(['p1', 'p4'])
    expect(outcome).toEqual({
      kind: 'deleted',
      roomId: 'r3',
      previousNumber: 3,
      removedPassageIds: ['p2', 'p3'],
      entranceChanged: false,
      selectRoomId: 'r4',
      unreachableRoomIds: ['r4', 'r5'],
    })

    const validation = validateDungeon(dungeon)
    expect(validation.ok).toBe(true)
    if (validation.ok) {
      expect(codesOf(validation.warnings)).toEqual(['room-unreachable', 'room-unreachable'])
    }
  })

  it('selects the new last room when the room with the highest number is deleted', () => {
    const { dungeon, outcome } = deleteRoom(createStart(), 'r5')

    expect(dungeon.roomOrder).toEqual(['r1', 'r2', 'r3', 'r4'])
    expect(outcome).toMatchObject({
      kind: 'deleted',
      previousNumber: 5,
      removedPassageIds: ['p4'],
      selectRoomId: 'r4',
      unreachableRoomIds: [],
    })
  })

  it('promotes the next room to entrance when room 1 is deleted, and reports the change', () => {
    const { dungeon, outcome } = deleteRoom(createStart(), 'r1')

    expect(dungeon.roomOrder).toEqual(['r2', 'r3', 'r4', 'r5'])
    expect(getEntranceId(dungeon)).toBe('r2')
    expect(outcome).toMatchObject({
      kind: 'deleted',
      removedPassageIds: ['p1'],
      entranceChanged: true,
      selectRoomId: 'r2',
      unreachableRoomIds: [],
    })
  })

  it('refuses to delete the only room, changing nothing', () => {
    const single = deepFreeze(createRowDungeonFixture(1))
    const result = deleteRoom(single, 'r1')
    expect(result.dungeon).toBe(single)
    expect(result.outcome).toEqual({ kind: 'rejected', roomId: 'r1', reason: 'last-room' })
  })

  it('throws for a room that is not in the dungeon, including names inherited from Object', () => {
    expect(() => deleteRoom(createStart(), 'ghost')).toThrow(RangeError)
    expect(() => deleteRoom(createStart(), 'constructor')).toThrow(RangeError)
  })

  it('shares everything it does not change, and removes nothing else when the room is loose', () => {
    const start = deepFreeze(createLooseRoomDungeonFixture())
    const { dungeon, outcome } = deleteRoom(start, 'r3')

    expect(dungeon.passageways).toBe(start.passageways)
    expect(dungeon.rooms['r1']).toBe(start.rooms['r1'])
    expect(outcome).toMatchObject({
      removedPassageIds: [],
      selectRoomId: 'r2',
      unreachableRoomIds: [],
    })
  })
})
