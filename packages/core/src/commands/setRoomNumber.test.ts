import { describe, expect, it } from 'vitest'
import { getEntranceId } from '../queries/rooms'
import { createRowDungeonFixture } from '../testing/fixtures'
import { deepFreeze } from '../testing/freeze'
import { validateDungeon } from '../validation/validate'
import { setRoomNumber } from './setRoomNumber'

/**
 * Creates a frozen dungeon of five rooms in a row, `r1` to `r5`, numbered in that order.
 * Freezing means any attempt by a command to modify it throws.
 *
 * @returns The dungeon.
 */
function createStart() {
  return deepFreeze(createRowDungeonFixture(5))
}

describe('setRoomNumber', () => {
  it('swaps places with the room that has the requested number', () => {
    const { dungeon, outcome } = setRoomNumber(createStart(), 'r4', 2)

    expect(dungeon.roomOrder).toEqual(['r1', 'r4', 'r3', 'r2', 'r5'])
    expect(outcome).toEqual({
      kind: 'moved',
      roomId: 'r4',
      number: 2,
      previousNumber: 4,
      swappedWithId: 'r2',
      clamped: false,
      entranceChanged: false,
    })
    expect(validateDungeon(dungeon).ok).toBe(true)
  })

  it('limits a number above the room count to the highest number', () => {
    const { dungeon, outcome } = setRoomNumber(createStart(), 'r2', 99)

    expect(dungeon.roomOrder).toEqual(['r1', 'r5', 'r3', 'r4', 'r2'])
    expect(outcome).toEqual({
      kind: 'moved',
      roomId: 'r2',
      number: 5,
      previousNumber: 2,
      swappedWithId: 'r5',
      clamped: true,
      entranceChanged: false,
    })
  })

  it('changes nothing when the room already has the number, including after clamping', () => {
    const start = createStart()

    const same = setRoomNumber(start, 'r3', 3)
    expect(same.dungeon).toBe(start)
    expect(same.outcome).toEqual({ kind: 'unchanged', roomId: 'r3', number: 3 })

    const clampedToSelf = setRoomNumber(start, 'r5', 99)
    expect(clampedToSelf.dungeon).toBe(start)
    expect(clampedToSelf.outcome).toEqual({ kind: 'unchanged', roomId: 'r5', number: 5 })
  })

  it('makes a room the entrance when it is given number 1, and reports the change', () => {
    const { dungeon, outcome } = setRoomNumber(createStart(), 'r3', 1)

    expect(dungeon.roomOrder).toEqual(['r3', 'r2', 'r1', 'r4', 'r5'])
    expect(getEntranceId(dungeon)).toBe('r3')
    expect(outcome).toMatchObject({ kind: 'moved', swappedWithId: 'r1', entranceChanged: true })
  })

  it('also reports an entrance change when room 1 is given another number', () => {
    const { dungeon, outcome } = setRoomNumber(createStart(), 'r1', 2)

    expect(dungeon.roomOrder).toEqual(['r2', 'r1', 'r3', 'r4', 'r5'])
    expect(getEntranceId(dungeon)).toBe('r2')
    expect(outcome).toMatchObject({ kind: 'moved', swappedWithId: 'r2', entranceChanged: true })
  })

  it('rejects numbers that are not whole numbers of at least 1, changing nothing', () => {
    const start = createStart()
    for (const requested of [0, -1, -3, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      const result = setRoomNumber(start, 'r2', requested)
      expect(result.dungeon).toBe(start)
      expect(result.outcome).toEqual({ kind: 'rejected', roomId: 'r2' })
    }
  })

  it('leaves a single-room dungeon unchanged whatever valid number is asked for', () => {
    const single = deepFreeze(createRowDungeonFixture(1))
    const result = setRoomNumber(single, 'r1', 5)
    expect(result.dungeon).toBe(single)
    expect(result.outcome).toEqual({ kind: 'unchanged', roomId: 'r1', number: 1 })
  })

  it('throws for a room that is not in the dungeon, including names inherited from Object', () => {
    expect(() => setRoomNumber(createStart(), 'ghost', 2)).toThrow(RangeError)
    expect(() => setRoomNumber(createStart(), 'constructor', 2)).toThrow(RangeError)
  })

  it('shares the rooms and passageways with the input, because only the order changes', () => {
    const start = createStart()
    const { dungeon } = setRoomNumber(start, 'r4', 2)
    expect(dungeon.rooms).toBe(start.rooms)
    expect(dungeon.passageways).toBe(start.passageways)
  })
})
