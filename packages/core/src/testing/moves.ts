import * as fc from 'fast-check'
import { addRoomInDirection, type AddRoomResult } from '../commands/addRoomInDirection'
import { createDungeon } from '../commands/createDungeon'
import { DIRECTIONS, type Direction } from '../grid'
import type { Dungeon } from '../schema/dungeon'
import type { Id } from '../schema/primitives'
import { createTestContext } from './context'
import { deepFreeze } from './freeze'

/**
 * One random instruction: which room to act from, which way to go and how far.
 *
 * @argument pick A number turned into a room by taking it modulo the current room count.
 * @argument direction The direction to add a room in.
 * @argument distance How many cells away the target is. Defaults to 1.
 */
export interface Move {
  readonly pick: number
  readonly direction: Direction
  readonly distance?: number | undefined
}

/**
 * What happened at one step of a run.
 *
 * @argument before The dungeon before the move, frozen.
 * @argument fromId The room the move was made from.
 * @argument direction The direction of the move.
 * @argument distance The distance of the move.
 * @argument result What the command returned.
 */
export interface Step {
  readonly before: Dungeon
  readonly fromId: Id
  readonly direction: Direction
  readonly distance: number
  readonly result: AddRoomResult
}

/**
 * Generates random moves, including moves that go several cells.
 */
export const moveArbitrary = fc.record({
  pick: fc.nat(),
  direction: fc.constantFrom(...DIRECTIONS),
  distance: fc.integer({ min: 1, max: 3 }),
})

/**
 * Generates random sequences of up to 40 moves, which build dungeons of up to 41 rooms.
 */
export const movesArbitrary = fc.array(moveArbitrary, { maxLength: 40 })

/**
 * The settings used for every property.
 */
export const PROPERTY_OPTIONS = { numRuns: 200 }

/**
 * Applies moves one after another to a new dungeon, freezing every dungeon along the way
 * so that any mutation by a command throws.
 *
 * @param moves The moves to apply, in order.
 * @returns A record of every step.
 */
export function runMoves(moves: readonly Move[]): Step[] {
  const context = createTestContext()
  let dungeon = deepFreeze(createDungeon(context))
  const steps: Step[] = []

  for (const move of moves) {
    const fromId = dungeon.roomOrder[move.pick % dungeon.roomOrder.length]
    if (fromId === undefined) throw new Error('A dungeon must always have at least one room')
    const distance = move.distance ?? 1
    const result = addRoomInDirection(context, dungeon, fromId, move.direction, distance)
    steps.push({ before: dungeon, fromId, direction: move.direction, distance, result })
    dungeon = deepFreeze(result.dungeon)
  }

  return steps
}

/**
 * Builds a dungeon by applying moves to a new one.
 *
 * @param moves The moves to apply, in order.
 * @returns The finished dungeon, frozen. With no moves, a dungeon holding only its entrance room.
 */
export function buildDungeon(moves: readonly Move[]): Dungeon {
  const last = runMoves(moves).at(-1)
  return deepFreeze(last === undefined ? createDungeon(createTestContext()) : last.result.dungeon)
}
