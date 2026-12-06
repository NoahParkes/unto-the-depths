import * as fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { cellKey, cellsBetween, cellsEqual, step, type Cell, type Direction } from '../grid'
import { requireRoom } from '../queries/rooms'
import { createTestContext } from '../testing/context'
import { PROPERTY_OPTIONS, movesArbitrary, runMoves } from '../testing/moves'
import { validateDungeon } from '../validation/validate'
import { addRoomInDirection } from './addRoomInDirection'

/**
 * Returns the cell a number of steps away in a direction.
 *
 * @param from The starting cell.
 * @param direction The direction to go in.
 * @param distance How many steps to take.
 * @returns The cell reached.
 */
function cellAway(from: Cell, direction: Direction, distance: number): Cell {
  let cell = from
  for (let travelled = 0; travelled < distance; travelled++) cell = step(cell, direction)
  return cell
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
      PROPERTY_OPTIONS,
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
      PROPERTY_OPTIONS,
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
            case 'blocked':
              expect(result.dungeon).toBe(before)
              break
          }
        }
      }),
      PROPERTY_OPTIONS,
    )
  })

  it('never moves or renumbers existing rooms, and selects the room at the target', () => {
    fc.assert(
      fc.property(movesArbitrary, (moves) => {
        for (const { before, fromId, direction, distance, result } of runMoves(moves)) {
          for (const room of Object.values(before.rooms)) {
            expect(requireRoom(result.dungeon, room.id).cell).toEqual(room.cell)
          }
          expect(result.dungeon.roomOrder.slice(0, before.roomOrder.length)).toEqual(
            before.roomOrder,
          )

          const from = requireRoom(before, fromId)
          if (result.outcome.kind === 'blocked') {
            expect(result.outcome.roomId).toBe(fromId)
          } else {
            const selected = requireRoom(result.dungeon, result.outcome.roomId)
            expect(selected.cell).toEqual(cellAway(from.cell, direction, distance))
          }
        }
      }),
      PROPERTY_OPTIONS,
    )
  })

  it('only blocks a move for a real reason', () => {
    fc.assert(
      fc.property(movesArbitrary, (moves) => {
        for (const { before, fromId, direction, distance, result } of runMoves(moves)) {
          if (result.outcome.kind !== 'blocked') continue
          const from = requireRoom(before, fromId)
          const target = cellAway(from.cell, direction, distance)
          const { blockedBy } = result.outcome

          if (blockedBy.type === 'room') {
            const blocker = requireRoom(before, blockedBy.id)
            const between = cellsBetween(from.cell, target)
            expect(between.some((cell) => cellsEqual(cell, blocker.cell))).toBe(true)
          } else {
            const passage = before.passageways[blockedBy.id]
            const [first, second] = (passage?.ends ?? []).map(
              (end) => requireRoom(before, end.roomId).cell,
            )
            expect(first).toBeDefined()
            expect(second).toBeDefined()
            if (first !== undefined && second !== undefined) {
              expect(cellsBetween(first, second).some((cell) => cellsEqual(cell, target))).toBe(
                true,
              )
            }
          }
        }
      }),
      PROPERTY_OPTIONS,
    )
  })

  it('treats a repeated move as a no-op and is deterministic', () => {
    fc.assert(
      fc.property(movesArbitrary, (moves) => {
        const steps = runMoves(moves)
        expect(runMoves(moves).map((entry) => entry.result.dungeon)).toEqual(
          steps.map((entry) => entry.result.dungeon),
        )

        for (const { fromId, direction, distance, result } of steps) {
          const repeated = addRoomInDirection(
            createTestContext(),
            result.dungeon,
            fromId,
            direction,
            distance,
          )
          expect(repeated.outcome.kind).toBe(
            result.outcome.kind === 'blocked' ? 'blocked' : 'exists',
          )
          expect(repeated.dungeon).toBe(result.dungeon)
        }
      }),
      PROPERTY_OPTIONS,
    )
  })
})
