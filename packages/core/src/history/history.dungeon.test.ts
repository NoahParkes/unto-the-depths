import { describe, expect, it } from 'vitest'
import { addRoomInDirection } from '../commands/addRoomInDirection'
import { createDungeon } from '../commands/createDungeon'
import { updateRoom } from '../commands/updateRoom'
import { getEntranceId } from '../queries/rooms'
import { createTestContext } from '../testing/context'
import { deepFreeze } from '../testing/freeze'
import { validateDungeon } from '../validation/validate'
import {
  canRedo,
  canUndo,
  createHistory,
  currentState,
  isDirty,
  recordEdit,
  redoEdit,
  undoEdit,
} from './history'

describe('the history with real dungeon commands', () => {
  it('hands back the very same dungeon objects on undo and redo, so unchanged rooms stay shared', () => {
    const context = createTestContext()
    const initial = deepFreeze(createDungeon(context))
    const entranceId = getEntranceId(initial)
    const added = deepFreeze(addRoomInDirection(context, initial, entranceId, 'E').dungeon)

    const history = recordEdit(createHistory(initial), added, { label: 'Add room' })

    expect(currentState(undoEdit(history))).toBe(initial)
    expect(currentState(redoEdit(undoEdit(history)))).toBe(added)
    expect(added.rooms[entranceId]).toBe(initial.rooms[entranceId])
  })

  it('undoes a run of commands step by step to the starting dungeon, and redoes them to the end', () => {
    const context = createTestContext()
    const initial = deepFreeze(createDungeon(context))
    let history = createHistory(initial)
    let current = initial
    let roomId = getEntranceId(initial)

    for (const direction of ['E', 'S', 'W', 'N'] as const) {
      const result = addRoomInDirection(context, current, roomId, direction)
      current = deepFreeze(result.dungeon)
      roomId = result.outcome.roomId
      history = recordEdit(history, current, { label: `Add room ${direction}` })
    }
    const final = current
    expect(Object.keys(final.rooms)).toHaveLength(4)
    expect(isDirty(history)).toBe(true)

    for (let undone = 0; undone < 4; undone++) {
      history = undoEdit(history)
      expect(validateDungeon(currentState(history)).ok).toBe(true)
    }
    expect(currentState(history)).toBe(initial)
    expect(canUndo(history)).toBe(false)
    expect(isDirty(history)).toBe(false)

    for (let redone = 0; redone < 4; redone++) history = redoEdit(history)
    expect(currentState(history)).toBe(final)
    expect(canRedo(history)).toBe(false)
  })

  it('records nothing for a command that changes nothing', () => {
    const context = createTestContext()
    const initial = deepFreeze(createDungeon(context))
    const entranceId = getEntranceId(initial)
    const created = deepFreeze(addRoomInDirection(context, initial, entranceId, 'E').dungeon)
    const history = recordEdit(createHistory(initial), created)

    const repeated = addRoomInDirection(context, created, entranceId, 'E')
    const unedited = updateRoom(created, entranceId, {})

    expect(recordEdit(history, repeated.dungeon)).toBe(history)
    expect(recordEdit(history, unedited)).toBe(history)
  })
})
