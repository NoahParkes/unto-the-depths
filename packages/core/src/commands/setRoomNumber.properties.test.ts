import * as fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { getEntranceId, getRoomNumber } from '../queries/rooms'
import type { Dungeon } from '../schema/dungeon'
import type { Id } from '../schema/primitives'
import { deepFreeze } from '../testing/freeze'
import { PROPERTY_OPTIONS, buildDungeon, movesArbitrary } from '../testing/moves'
import { validateDungeon } from '../validation/validate'
import { setRoomNumber, type SetRoomNumberResult } from './setRoomNumber'

/**
 * One random renumbering request.
 *
 * @argument pick A number turned into a room by taking it modulo the current room count.
 * @argument requested The number to ask for, which may be out of range or not a whole number.
 */
interface Renumber {
  readonly pick: number
  readonly requested: number
}

/**
 * What happened at one step of a run.
 *
 * @argument before The dungeon before the request, frozen.
 * @argument roomId The room that was renumbered.
 * @argument requested The number that was asked for.
 * @argument result What the command returned.
 */
interface RenumberStep {
  readonly before: Dungeon
  readonly roomId: Id
  readonly requested: number
  readonly result: SetRoomNumberResult
}

/**
 * Generates requested numbers: mostly whole numbers around and beyond the valid range,
 * plus the awkward values a user could type.
 */
const requestedArbitrary = fc.oneof(
  fc.integer({ min: -3, max: 60 }),
  fc.constantFrom(Number.NaN, Number.POSITIVE_INFINITY, 0.5, 1.5),
)

/**
 * Generates random sequences of up to 30 renumbering requests.
 */
const renumbersArbitrary = fc.array(fc.record({ pick: fc.nat(), requested: requestedArbitrary }), {
  maxLength: 30,
})

/**
 * Applies renumbering requests one after another, freezing every dungeon along the way
 * so that any mutation by the command throws.
 *
 * @param start The dungeon to begin with.
 * @param requests The requests to apply, in order.
 * @returns A record of every step.
 */
function runRenumbers(start: Dungeon, requests: readonly Renumber[]): RenumberStep[] {
  let dungeon = deepFreeze(start)
  const steps: RenumberStep[] = []

  for (const { pick, requested } of requests) {
    const roomId = dungeon.roomOrder[pick % dungeon.roomOrder.length]
    if (roomId === undefined) throw new Error('A dungeon must always have at least one room')
    const result = setRoomNumber(dungeon, roomId, requested)
    steps.push({ before: dungeon, roomId, requested, result })
    dungeon = deepFreeze(result.dungeon)
  }

  return steps
}

/**
 * Returns whether a requested number is one the command must reject.
 *
 * @param requested The requested number.
 * @returns True if the number is not a whole number of at least 1.
 */
function isInvalidRequest(requested: number): boolean {
  return !Number.isInteger(requested) || requested < 1
}

describe('setRoomNumber properties', () => {
  it('keeps the room order a permutation of the same rooms, and the dungeon valid', () => {
    fc.assert(
      fc.property(movesArbitrary, renumbersArbitrary, (moves, requests) => {
        for (const { before, result } of runRenumbers(buildDungeon(moves), requests)) {
          const after = result.dungeon
          expect(new Set(after.roomOrder).size).toBe(after.roomOrder.length)
          expect([...after.roomOrder].sort()).toEqual([...before.roomOrder].sort())
          expect(after.rooms).toBe(before.rooms)
          expect(after.passageways).toBe(before.passageways)

          const validation = validateDungeon(after)
          expect(validation.ok).toBe(true)
          if (validation.ok) expect(validation.warnings).toEqual([])
        }
      }),
      PROPERTY_OPTIONS,
    )
  })

  it('reports exactly what happened', () => {
    fc.assert(
      fc.property(movesArbitrary, renumbersArbitrary, (moves, requests) => {
        for (const { before, roomId, requested, result } of runRenumbers(
          buildDungeon(moves),
          requests,
        )) {
          const { dungeon: after, outcome } = result
          expect(outcome.kind === 'rejected').toBe(isInvalidRequest(requested))

          if (outcome.kind !== 'moved') {
            expect(after).toBe(before)
            continue
          }

          expect(outcome.number).toBeLessThanOrEqual(before.roomOrder.length)
          expect(outcome.clamped).toBe(outcome.number !== requested)
          expect(getRoomNumber(before, roomId)).toBe(outcome.previousNumber)
          expect(getRoomNumber(after, roomId)).toBe(outcome.number)
          expect(getRoomNumber(after, outcome.swappedWithId)).toBe(outcome.previousNumber)
          expect(outcome.entranceChanged).toBe(getEntranceId(before) !== getEntranceId(after))

          for (const otherId of before.roomOrder) {
            if (otherId === roomId || otherId === outcome.swappedWithId) continue
            expect(getRoomNumber(after, otherId)).toBe(getRoomNumber(before, otherId))
          }
        }
      }),
      PROPERTY_OPTIONS,
    )
  })

  it('treats a repeated request as a no-op', () => {
    fc.assert(
      fc.property(movesArbitrary, renumbersArbitrary, (moves, requests) => {
        for (const { roomId, requested, result } of runRenumbers(buildDungeon(moves), requests)) {
          const repeated = setRoomNumber(result.dungeon, roomId, requested)
          expect(repeated.outcome.kind).toBe(isInvalidRequest(requested) ? 'rejected' : 'unchanged')
          expect(repeated.dungeon).toBe(result.dungeon)
        }
      }),
      PROPERTY_OPTIONS,
    )
  })

  it('can be undone by asking for the previous number', () => {
    fc.assert(
      fc.property(movesArbitrary, renumbersArbitrary, (moves, requests) => {
        for (const { before, roomId, result } of runRenumbers(buildDungeon(moves), requests)) {
          if (result.outcome.kind !== 'moved') continue
          const undone = setRoomNumber(result.dungeon, roomId, result.outcome.previousNumber)
          expect(undone.dungeon.roomOrder).toEqual(before.roomOrder)
        }
      }),
      PROPERTY_OPTIONS,
    )
  })
})
