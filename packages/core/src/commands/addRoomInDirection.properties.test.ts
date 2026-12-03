import * as fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { DIRECTIONS, cellKey, step, type Direction } from '../grid'
import { requireRoom } from '../queries/rooms'
import type { Dungeon } from '../schema/dungeon'
import type { Id } from '../schema/primitives'
import { createTestContext } from '../testing/context'
import { deepFreeze } from '../testing/freeze'
import { validateDungeon } from '../validation/validate'
import { addRoomInDirection, type AddRoomResult } from './addRoomInDirection'
import { createDungeon } from './createDungeon'

/**
 * One random instruction: which room to act from and which way to go.
 *
 * @argument pick A number turned into a room by taking it modulo the current room count.
 * @argument direction The direction to add a room in.
 */
interface Move {
  readonly pick: number
  readonly direction: Direction
}

/**
 * What happened at one step of a run.
 *
 * @argument before The dungeon before the move, frozen.
 * @argument fromId The room the move was made from.
 * @argument direction The direction of the move.
 * @argument result What the command returned.
 */
interface Step {
  readonly before: Dungeon
  readonly fromId: Id
  readonly direction: Direction
  readonly result: AddRoomResult
}

/**
 * Generates random moves.
 */
const moveArbitrary: fc.Arbitrary<Move> = fc.record({
  pick: fc.nat(),
  direction: fc.constantFrom(...DIRECTIONS),
})

/**
 * Generates random sequences of up to 40 moves.
 */
const movesArbitrary = fc.array(moveArbitrary, { maxLength: 40 })

/**
 * The settings used for every property.
 */
const OPTIONS = { numRuns: 200 }

/**
 * Applies moves one after another to a new dungeon, freezing every dungeon along the way
 * so that any mutation by the command throws.
 *
 * @param moves The moves to apply, in order.
 * @returns A record of every step.
 */
function runMoves(moves: readonly Move[]): Step[] {
  const context = createTestContext()
  let dungeon = deepFreeze(createDungeon(context))
  const steps: Step[] = []

  for (const move of moves) {
    const fromId = dungeon.roomOrder[move.pick % dungeon.roomOrder.length]
    if (fromId === undefined) throw new Error('A dungeon must always have at least one room')
    const result = addRoomInDirection(context, dungeon, fromId, move.direction)
    steps.push({ before: dungeon, fromId, direction: move.direction, result })
    dungeon = deepFreeze(result.dungeon)
  }

  return steps
}

describe('addRoomInDirection properties', () => {
  it('leaves a valid dungeon with no warnings after every step', () => {
    fc.assert(
      fc.property(movesArbitrary, (moves) => {
        for (const { result } of runMoves(moves)) {
          const validation = validateDungeon(result.dungeon)
          expect(validation.ok).toBe(true)
          if (validation.ok) expect(validation.warnings).toEqual([])
        }
      }),
      OPTIONS,
    )
  })

  it('never puts two rooms in the same cell', () => {
    fc.assert(
      fc.property(movesArbitrary, (moves) => {
        for (const { result } of runMoves(moves)) {
          const rooms = Object.values(result.dungeon.rooms)
          expect(new Set(rooms.map((room) => cellKey(room.cell))).size).toBe(rooms.length)
        }
      }),
      OPTIONS,
    )
  })

  it('adds exactly what each outcome says, and nothing more', () => {
    fc.assert(
      fc.property(movesArbitrary, (moves) => {
        for (const { before, result } of runMoves(moves)) {
          const rooms = Object.keys(result.dungeon.rooms).length - Object.keys(before.rooms).length
          const passages =
            Object.keys(result.dungeon.passageways).length - Object.keys(before.passageways).length
          switch (result.outcome.kind) {
            case 'created':
              expect([rooms, passages]).toEqual([1, 1])
              break
            case 'connected':
              expect([rooms, passages]).toEqual([0, 1])
              break
            case 'exists':
              expect(result.dungeon).toBe(before)
              break
          }
        }
      }),
      OPTIONS,
    )
  })

  it('never moves or renumbers existing rooms, and selects the room in the chosen direction', () => {
    fc.assert(
      fc.property(movesArbitrary, (moves) => {
        for (const { before, fromId, direction, result } of runMoves(moves)) {
          for (const room of Object.values(before.rooms)) {
            expect(requireRoom(result.dungeon, room.id).cell).toEqual(room.cell)
          }
          expect(result.dungeon.roomOrder.slice(0, before.roomOrder.length)).toEqual(
            before.roomOrder,
          )

          const expectedCell = step(requireRoom(before, fromId).cell, direction)
          expect(requireRoom(result.dungeon, result.outcome.roomId).cell).toEqual(expectedCell)
        }
      }),
      OPTIONS,
    )
  })

  it('treats a repeated move as a no-op and is deterministic', () => {
    fc.assert(
      fc.property(movesArbitrary, (moves) => {
        const steps = runMoves(moves)
        expect(runMoves(moves).map((entry) => entry.result.dungeon)).toEqual(
          steps.map((entry) => entry.result.dungeon),
        )

        for (const { fromId, direction, result } of steps) {
          const repeated = addRoomInDirection(
            createTestContext(),
            result.dungeon,
            fromId,
            direction,
          )
          expect(repeated.outcome.kind).toBe('exists')
          expect(repeated.dungeon).toBe(result.dungeon)
        }
      }),
      OPTIONS,
    )
  })
})
