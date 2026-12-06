import * as fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { deepFreeze } from '../testing/freeze'
import { PROPERTY_OPTIONS } from '../testing/moves'
import {
  canRedo,
  canUndo,
  createHistory,
  currentState,
  recordEdit,
  redoEdit,
  undoEdit,
  type History,
} from './history'

/**
 * One random operation on a history.
 */
type Operation =
  | { readonly kind: 'edit'; readonly value: number }
  | { readonly kind: 'undo' }
  | { readonly kind: 'redo' }

/**
 * Generates random operations. Edit values come from a small range so that edits which change nothing
 * are common.
 */
const operationArbitrary: fc.Arbitrary<Operation> = fc.oneof(
  fc.record({ kind: fc.constant('edit' as const), value: fc.integer({ min: 0, max: 5 }) }),
  fc.constant({ kind: 'undo' as const }),
  fc.constant({ kind: 'redo' as const }),
)

describe('history properties', () => {
  it('always matches a simple model: a timeline of states and a cursor', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 6 }),
        fc.array(operationArbitrary, { maxLength: 60 }),
        (limit, operations) => {
          let history: History<number> = deepFreeze(createHistory(0, limit))
          let timeline = [0]
          let cursor = 0

          for (const operation of operations) {
            if (operation.kind === 'edit') {
              history = recordEdit(history, operation.value)
              if (operation.value !== timeline[cursor]) {
                timeline = [...timeline.slice(0, cursor + 1), operation.value]
                cursor = timeline.length - 1
                if (cursor > limit) {
                  timeline = timeline.slice(1)
                  cursor -= 1
                }
              }
            } else if (operation.kind === 'undo') {
              history = undoEdit(history)
              cursor = Math.max(0, cursor - 1)
            } else {
              history = redoEdit(history)
              cursor = Math.min(timeline.length - 1, cursor + 1)
            }
            history = deepFreeze(history)

            expect(currentState(history)).toBe(timeline[cursor])
            expect(history.past.map((entry) => entry.state)).toEqual(timeline.slice(0, cursor))
            expect(history.future.map((entry) => entry.state)).toEqual(timeline.slice(cursor + 1))
            expect(canUndo(history)).toBe(cursor > 0)
            expect(canRedo(history)).toBe(cursor < timeline.length - 1)
          }
        },
      ),
      PROPERTY_OPTIONS,
    )
  })
})
