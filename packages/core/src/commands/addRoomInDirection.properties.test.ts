import * as fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { cellKey, step } from '../grid'
import { requireRoom } from '../queries/rooms'
import { createTestContext } from '../testing/context'
import { PROPERTY_OPTIONS, movesArbitrary, runMoves } from '../testing/moves'
import { validateDungeon } from '../validation/validate'
import { addRoomInDirection } from './addRoomInDirection'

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
              expect(result.dungeon).toBe(before)
              break
          }
        }
      }),
      PROPERTY_OPTIONS,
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
      PROPERTY_OPTIONS,
    )
  })
})
