import { describe, expect, it } from 'vitest'
import { deepFreeze } from '../testing/freeze'
import {
  COALESCE_WINDOW_MS,
  canRedo,
  canUndo,
  createHistory,
  currentState,
  isDirty,
  markSaved,
  recordEdit,
  redoEdit,
  redoLabel,
  undoEdit,
  undoLabel,
  type History,
} from './history'

/**
 * Records states one after another, freezing every version so that any mutation by the history throws.
 *
 * @param start The history to begin with.
 * @param states The states to record, in order.
 * @returns The final history.
 */
function applyEdits<T>(start: History<T>, states: readonly T[]): History<T> {
  return states.reduce((history, state) => deepFreeze(recordEdit(history, state)), start)
}

/**
 * Records an edit marked as typing in a field.
 *
 * @param history The history to add to.
 * @param value The new state.
 * @param at When the edit happened, in milliseconds.
 * @returns The updated history.
 */
function type(history: History<number>, value: number, at: number): History<number> {
  return deepFreeze(recordEdit(history, value, { coalesceKey: 'title', at }))
}

/**
 * Lists the states in the undo stack, oldest first.
 *
 * @param history The history to read.
 * @returns The past states.
 */
function pastStates<T>(history: History<T>): T[] {
  return history.past.map((entry) => entry.state)
}

/**
 * Lists the states in the redo stack, nearest first.
 *
 * @param history The history to read.
 * @returns The future states.
 */
function futureStates<T>(history: History<T>): T[] {
  return history.future.map((entry) => entry.state)
}

describe('createHistory', () => {
  it('starts with nothing to undo or redo and no unsaved changes, and rejects an invalid limit', () => {
    const history = createHistory('a')
    expect(currentState(history)).toBe('a')
    expect(canUndo(history)).toBe(false)
    expect(canRedo(history)).toBe(false)
    expect(isDirty(history)).toBe(false)
    for (const limit of [0, -1, 1.5, Number.NaN]) {
      expect(() => createHistory('a', limit)).toThrow(RangeError)
    }
  })
})

describe('recordEdit', () => {
  it('moves the previous state to the undo stack and marks the document as changed', () => {
    const start = deepFreeze(createHistory(1))
    const edited = recordEdit(start, 2, { label: 'Set to 2' })
    expect(currentState(edited)).toBe(2)
    expect(pastStates(edited)).toEqual([1])
    expect(canUndo(edited)).toBe(true)
    expect(isDirty(edited)).toBe(true)
  })

  it('returns the very same history when the state is the very same object', () => {
    const state = { value: 1 }
    const start = deepFreeze(createHistory(state))
    expect(recordEdit(start, state)).toBe(start)
  })
})

describe('undoEdit and redoEdit', () => {
  it('step back and forward through the states, and do nothing at either end', () => {
    const edited = applyEdits(deepFreeze(createHistory(1)), [2, 3])

    const back = undoEdit(undoEdit(edited))
    expect(currentState(back)).toBe(1)
    expect(canUndo(back)).toBe(false)
    expect(canRedo(back)).toBe(true)
    expect(undoEdit(back)).toBe(back)

    const forward = redoEdit(redoEdit(back))
    expect(currentState(forward)).toBe(3)
    expect(canRedo(forward)).toBe(false)
    expect(redoEdit(forward)).toBe(forward)
  })

  it('discard what could have been redone when a new edit follows an undo', () => {
    const edited = applyEdits(deepFreeze(createHistory(1)), [2, 3])
    const branched = recordEdit(undoEdit(edited), 4)
    expect(currentState(branched)).toBe(4)
    expect(pastStates(branched)).toEqual([1, 2])
    expect(canRedo(branched)).toBe(false)
  })
})

describe('the history limit', () => {
  it('drops the oldest steps when it is exceeded', () => {
    let history = applyEdits(deepFreeze(createHistory(0, 3)), [1, 2, 3, 4, 5, 6])
    expect(currentState(history)).toBe(6)
    expect(pastStates(history)).toEqual([3, 4, 5])

    for (let undone = 0; undone < 3; undone++) history = undoEdit(history)
    expect(currentState(history)).toBe(3)
    expect(canUndo(history)).toBe(false)
  })
})

describe('labels', () => {
  it('report the edit that undo would reverse and the edit that redo would apply', () => {
    let history = deepFreeze(createHistory(0))
    history = recordEdit(history, 1, { label: 'Add room' })
    history = recordEdit(history, 2, { label: 'Rename room' })
    expect(undoLabel(history)).toBe('Rename room')
    expect(redoLabel(history)).toBeUndefined()

    history = undoEdit(history)
    expect(undoLabel(history)).toBe('Add room')
    expect(redoLabel(history)).toBe('Rename room')

    history = undoEdit(history)
    expect(undoLabel(history)).toBeUndefined()
    expect(redoLabel(history)).toBe('Add room')
  })
})

describe('unsaved changes', () => {
  it('are tracked by identity, so undoing back to the saved state is clean again', () => {
    const first = { value: 1 }
    const second = { value: 2 }

    let history = deepFreeze(createHistory(first))
    history = recordEdit(history, second)
    expect(isDirty(history)).toBe(true)

    history = undoEdit(history)
    expect(isDirty(history)).toBe(false)

    history = redoEdit(history)
    expect(isDirty(history)).toBe(true)

    history = markSaved(history)
    expect(isDirty(history)).toBe(false)
    expect(markSaved(history)).toBe(history)

    history = recordEdit(history, { value: 2 })
    expect(isDirty(history)).toBe(true)
  })
})

describe('merging edits of the same kind', () => {
  it('turns rapid edits into one undo step, with the window measured from the latest edit', () => {
    const start = deepFreeze(createHistory(0))
    const typed = type(type(type(start, 1, 0), 2, 500), 3, 1400)
    expect(pastStates(typed)).toEqual([0])
    expect(currentState(typed)).toBe(3)
    expect(currentState(undoEdit(typed))).toBe(0)

    const atBoundary = type(type(start, 1, 0), 2, COALESCE_WINDOW_MS)
    expect(pastStates(atBoundary)).toEqual([0])
  })

  it('starts a new undo step after a pause longer than the window', () => {
    const start = deepFreeze(createHistory(0))
    const typed = type(type(start, 1, 0), 2, COALESCE_WINDOW_MS + 1)
    expect(pastStates(typed)).toEqual([0, 1])
  })

  it('keeps edits of different kinds separate', () => {
    const start = deepFreeze(createHistory(0))
    const first = recordEdit(start, 1, { coalesceKey: 'a', at: 0 })
    const second = recordEdit(first, 2, { coalesceKey: 'b', at: 10 })
    expect(pastStates(second)).toEqual([0, 1])
  })

  it('needs both a key and a time, and does not merge into an earlier time', () => {
    const start = deepFreeze(createHistory(0))
    const noKey = recordEdit(recordEdit(start, 1, { at: 0 }), 2, { at: 10 })
    expect(pastStates(noKey)).toEqual([0, 1])

    const noTime = recordEdit(recordEdit(start, 1, { coalesceKey: 'title' }), 2, {
      coalesceKey: 'title',
    })
    expect(pastStates(noTime)).toEqual([0, 1])

    const backwards = type(type(start, 1, 100), 2, 50)
    expect(pastStates(backwards)).toEqual([0, 1])
  })

  it('does not merge into an edit that was undone', () => {
    const start = deepFreeze(createHistory(0))
    const typed = type(type(start, 1, 0), 2, 10)
    const undone = undoEdit(typed)
    expect(currentState(undone)).toBe(0)

    const next = type(undone, 5, 20)
    expect(pastStates(next)).toEqual([0])
    expect(futureStates(next)).toEqual([])
  })
})
