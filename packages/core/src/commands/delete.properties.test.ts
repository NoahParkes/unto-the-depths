import * as fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { getEntranceId, getRoomNumber } from '../queries/rooms'
import type { Dungeon } from '../schema/dungeon'
import { otherEnd, passageConnects } from '../schema/passageway'
import type { Id } from '../schema/primitives'
import { deepFreeze } from '../testing/freeze'
import { PROPERTY_OPTIONS, buildDungeon, movesArbitrary } from '../testing/moves'
import { validateDungeon } from '../validation/validate'
import { deletePassageway, type DeletePassagewayResult } from './deletePassageway'
import { deleteRoom, type DeleteRoomResult } from './deleteRoom'

/**
 * The kinds of thing that can be deleted.
 */
const TARGETS = ['room', 'passage'] as const

/**
 * One random deletion request.
 *
 * @argument target Whether to delete a room or a passageway.
 * @argument pick A number turned into a room or passageway by taking it modulo how many there are.
 */
interface DeleteOp {
  readonly target: (typeof TARGETS)[number]
  readonly pick: number
}

/**
 * What happened at one step of a run.
 */
type DeleteStep =
  | {
      readonly kind: 'room'
      readonly before: Dungeon
      readonly id: Id
      readonly result: DeleteRoomResult
    }
  | {
      readonly kind: 'passage'
      readonly before: Dungeon
      readonly id: Id
      readonly result: DeletePassagewayResult
    }

/**
 * Generates random sequences of up to 60 deletion requests.
 */
const opsArbitrary = fc.array(fc.record({ target: fc.constantFrom(...TARGETS), pick: fc.nat() }), {
  maxLength: 60,
})

/**
 * Applies deletion requests one after another, freezing every dungeon along the way so that any
 * mutation by a command throws. Passageway requests are skipped when there are no passageways.
 *
 * @param start The dungeon to begin with.
 * @param ops The requests to apply, in order.
 * @returns A record of every step that was taken.
 */
function runDeletes(start: Dungeon, ops: readonly DeleteOp[]): DeleteStep[] {
  let dungeon = deepFreeze(start)
  const steps: DeleteStep[] = []

  for (const { target, pick } of ops) {
    if (target === 'room') {
      const id = dungeon.roomOrder[pick % dungeon.roomOrder.length]
      if (id === undefined) throw new Error('A dungeon must always have at least one room')
      const result = deleteRoom(dungeon, id)
      steps.push({ kind: 'room', before: dungeon, id, result })
      dungeon = deepFreeze(result.dungeon)
    } else {
      const ids = Object.keys(dungeon.passageways)
      const id = ids[pick % ids.length]
      if (id === undefined) continue
      const result = deletePassageway(dungeon, id)
      steps.push({ kind: 'passage', before: dungeon, id, result })
      dungeon = deepFreeze(result.dungeon)
    }
  }

  return steps
}

/**
 * An independent way of finding the rooms that cannot be reached from the entrance: a depth-first
 * search that looks through every passageway each time. It deliberately shares no code with the
 * breadth-first search the commands use, so the two can check each other.
 *
 * @param dungeon The dungeon to search.
 * @returns The IDs of the rooms with no route from the entrance, in table order.
 */
function expectedUnreachable(dungeon: Dungeon): Id[] {
  const reached = new Set<Id>()
  const entrance = dungeon.roomOrder[0]
  const stack = entrance === undefined ? [] : [entrance]

  for (let current = stack.pop(); current !== undefined; current = stack.pop()) {
    if (reached.has(current)) continue
    reached.add(current)
    for (const passage of Object.values(dungeon.passageways)) {
      const other = otherEnd(passage, current)
      if (other !== undefined) stack.push(other.roomId)
    }
  }

  return Object.keys(dungeon.rooms).filter((roomId) => !reached.has(roomId))
}

describe('deleteRoom and deletePassageway properties', () => {
  it('always leave a valid dungeon whose only warnings are about unreachable rooms', () => {
    fc.assert(
      fc.property(movesArbitrary, opsArbitrary, (moves, ops) => {
        for (const { result } of runDeletes(buildDungeon(moves), ops)) {
          const validation = validateDungeon(result.dungeon)
          expect(validation.ok).toBe(true)
          if (validation.ok) {
            for (const warning of validation.warnings) expect(warning.code).toBe('room-unreachable')
          }
        }
      }),
      PROPERTY_OPTIONS,
    )
  })

  it('delete a room together with exactly its passageways, and renumber the rooms above it', () => {
    fc.assert(
      fc.property(movesArbitrary, opsArbitrary, (moves, ops) => {
        for (const step of runDeletes(buildDungeon(moves), ops)) {
          if (step.kind !== 'room') continue
          const { before, id, result } = step
          const { dungeon: after, outcome } = result

          if (outcome.kind === 'rejected') {
            expect(before.roomOrder).toHaveLength(1)
            expect(after).toBe(before)
            continue
          }

          expect(after.roomOrder).toEqual(before.roomOrder.filter((roomId) => roomId !== id))
          expect(Object.hasOwn(after.rooms, id)).toBe(false)
          expect(Object.keys(after.rooms)).toHaveLength(Object.keys(before.rooms).length - 1)
          for (const room of Object.values(after.rooms)) {
            expect(room).toBe(before.rooms[room.id])
          }

          const attached = Object.values(before.passageways)
            .filter((passage) => passageConnects(passage, id))
            .map((passage) => passage.id)
          expect(outcome.removedPassageIds).toEqual(attached)
          for (const passage of Object.values(before.passageways)) {
            if (attached.includes(passage.id)) {
              expect(Object.hasOwn(after.passageways, passage.id)).toBe(false)
            } else {
              expect(after.passageways[passage.id]).toBe(passage)
            }
          }

          expect(getRoomNumber(before, id)).toBe(outcome.previousNumber)
          for (const otherId of after.roomOrder) {
            const was = getRoomNumber(before, otherId)
            expect(getRoomNumber(after, otherId)).toBe(was > outcome.previousNumber ? was - 1 : was)
          }

          expect(outcome.entranceChanged).toBe(getEntranceId(before) !== getEntranceId(after))
          expect(getRoomNumber(after, outcome.selectRoomId)).toBe(
            Math.min(outcome.previousNumber, after.roomOrder.length),
          )
          expect(outcome.unreachableRoomIds).toEqual(expectedUnreachable(after))
        }
      }),
      PROPERTY_OPTIONS,
    )
  })

  it('delete a passageway and nothing else, and report the cut-off rooms exactly', () => {
    fc.assert(
      fc.property(movesArbitrary, opsArbitrary, (moves, ops) => {
        for (const step of runDeletes(buildDungeon(moves), ops)) {
          if (step.kind !== 'passage') continue
          const { before, id, result } = step
          const { dungeon: after, outcome } = result

          expect(after.roomOrder).toBe(before.roomOrder)
          expect(after.rooms).toBe(before.rooms)
          expect(Object.hasOwn(after.passageways, id)).toBe(false)
          expect(Object.keys(after.passageways)).toHaveLength(
            Object.keys(before.passageways).length - 1,
          )
          for (const passage of Object.values(after.passageways)) {
            expect(passage).toBe(before.passageways[passage.id])
          }
          expect(outcome.unreachableRoomIds).toEqual(expectedUnreachable(after))
        }
      }),
      PROPERTY_OPTIONS,
    )
  })

  it('let a dungeon be emptied down to one room, but never to none', () => {
    fc.assert(
      fc.property(movesArbitrary, (moves) => {
        let dungeon = buildDungeon(moves)
        const total = dungeon.roomOrder.length

        for (let deleted = 1; deleted < total; deleted++) {
          const result = deleteRoom(dungeon, getEntranceId(dungeon))
          expect(result.outcome.kind).toBe('deleted')
          dungeon = deepFreeze(result.dungeon)
        }

        expect(dungeon.roomOrder).toHaveLength(1)
        expect(deleteRoom(dungeon, getEntranceId(dungeon)).outcome.kind).toBe('rejected')
        expect(validateDungeon(dungeon).ok).toBe(true)
      }),
      PROPERTY_OPTIONS,
    )
  })
})
