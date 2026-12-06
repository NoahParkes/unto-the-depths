import { describe, expect, it } from 'vitest'
import { DIRECTIONS, cellsEqual, opposite, step } from '../grid'
import { findPassageBetween, getEntranceId, requireRoom } from '../queries/rooms'
import { createTestContext } from '../testing/context'
import { deepFreeze } from '../testing/freeze'
import { validateDungeon } from '../validation/validate'
import { addRoomInDirection } from './addRoomInDirection'
import { createDungeon } from './createDungeon'
import { deletePassageway } from '..'

/**
 * Creates a new dungeon with only its entrance room, frozen so that any mutation throws.
 *
 * @returns The context, the frozen dungeon and the entrance room's ID.
 */
function createStart() {
  const context = createTestContext()
  const dungeon = deepFreeze(createDungeon(context))
  return { context, dungeon, entranceId: getEntranceId(dungeon) }
}

describe('addRoomInDirection', () => {
  it('creates a room and a passageway in an empty direction', () => {
    const { context, dungeon, entranceId } = createStart()
    const { dungeon: result, outcome } = addRoomInDirection(context, dungeon, entranceId, 'E')

    expect(outcome).toEqual({ kind: 'created', roomId: 'id-3', passageId: 'id-4' })
    expect(result.roomOrder).toEqual([entranceId, 'id-3'])
    expect(findPassageBetween(result, entranceId, 'id-3')?.id).toBe('id-4')
    expect(validateDungeon(result)).toEqual({ ok: true, dungeon: result, warnings: [] })
  })

  it('places the new room one cell away in every direction', () => {
    for (const direction of DIRECTIONS) {
      const { context, dungeon, entranceId } = createStart()
      const { dungeon: result, outcome } = addRoomInDirection(
        context,
        dungeon,
        entranceId,
        direction,
      )
      const origin = requireRoom(dungeon, entranceId).cell
      const placed = requireRoom(result, outcome.roomId).cell
      expect(cellsEqual(placed, step(origin, direction))).toBe(true)
    }
  })

  it('connects to an existing room instead of covering it, when building a loop of four rooms', () => {
    const { context, dungeon, entranceId } = createStart()
    const east = addRoomInDirection(context, dungeon, entranceId, 'E')
    const south = addRoomInDirection(context, east.dungeon, east.outcome.roomId, 'S')
    const west = addRoomInDirection(context, south.dungeon, south.outcome.roomId, 'W')
    const north = addRoomInDirection(context, west.dungeon, west.outcome.roomId, 'N')

    expect(north.outcome.kind).toBe('connected')
    expect(north.outcome.roomId).toBe(entranceId)
    expect(Object.keys(north.dungeon.rooms)).toHaveLength(4)
    expect(Object.keys(north.dungeon.passageways)).toHaveLength(4)
    expect(requireRoom(north.dungeon, entranceId).cell).toEqual({ col: 0, row: 0 })
    expect(validateDungeon(north.dungeon).ok).toBe(true)
  })

  it('does nothing when the rooms are already connected, whichever side it is tried from', () => {
    const { context, dungeon, entranceId } = createStart()
    const created = addRoomInDirection(context, dungeon, entranceId, 'E')

    const again = addRoomInDirection(context, created.dungeon, entranceId, 'E')
    expect(again.outcome).toEqual({ kind: 'exists', roomId: created.outcome.roomId })
    expect(again.dungeon).toBe(created.dungeon)

    const back = addRoomInDirection(context, created.dungeon, created.outcome.roomId, opposite('E'))
    expect(back.outcome).toEqual({ kind: 'exists', roomId: entranceId })
    expect(back.dungeon).toBe(created.dungeon)
  })

  it('shares everything it does not change with the input', () => {
    const { context, dungeon, entranceId } = createStart()
    const { dungeon: result } = addRoomInDirection(context, dungeon, entranceId, 'N')
    expect(result.rooms[entranceId]).toBe(dungeon.rooms[entranceId])
    expect(result.overview).toBe(dungeon.overview)
  })

  it('throws for an unknown room', () => {
    const { context, dungeon } = createStart()
    expect(() => addRoomInDirection(context, dungeon, 'ghost', 'N')).toThrow(RangeError)
  })

  it('creates a room several cells away, joined by a passageway across the empty cells', () => {
    const { context, dungeon, entranceId } = createStart()
    const { dungeon: result, outcome } = addRoomInDirection(context, dungeon, entranceId, 'N', 3)

    expect(outcome).toEqual({ kind: 'created', roomId: 'id-3', passageId: 'id-4' })
    expect(requireRoom(result, 'id-3').cell).toEqual({ col: 0, row: -3 })
    expect(findPassageBetween(result, entranceId, 'id-3')?.id).toBe('id-4')
    expect(validateDungeon(result)).toEqual({ ok: true, dungeon: result, warnings: [] })
  })

  it('connects to an existing room several cells away when nothing lies between', () => {
    const { context, dungeon, entranceId } = createStart()
    const far = addRoomInDirection(context, dungeon, entranceId, 'N', 2)
    const passage = findPassageBetween(far.dungeon, entranceId, far.outcome.roomId)
    if (passage === undefined) throw new Error('A passageway should join the two rooms')
    const apart = deletePassageway(far.dungeon, passage.id).dungeon

    const again = addRoomInDirection(context, apart, entranceId, 'N', 2)

    expect(again.outcome).toMatchObject({ kind: 'connected', roomId: far.outcome.roomId })
    expect(validateDungeon(again.dungeon).ok).toBe(true)
  })

  it('is blocked by a room in the way, and never skips it', () => {
    const { context, dungeon, entranceId } = createStart()
    const first = addRoomInDirection(context, dungeon, entranceId, 'N')
    const second = addRoomInDirection(context, first.dungeon, first.outcome.roomId, 'N')
    const input = deepFreeze(second.dungeon)

    const result = addRoomInDirection(context, input, entranceId, 'N', 2)

    expect(result.dungeon).toBe(input)
    expect(result.outcome).toEqual({
      kind: 'blocked',
      roomId: entranceId,
      blockedBy: { type: 'room', id: first.outcome.roomId },
    })
  })

  it('is blocked when the new room would sit on the path of a passageway', () => {
    const { context, dungeon, entranceId } = createStart()
    const far = addRoomInDirection(context, dungeon, entranceId, 'N', 3)
    const passage = findPassageBetween(far.dungeon, entranceId, far.outcome.roomId)
    if (passage === undefined) throw new Error('A passageway should join the two rooms')

    const along = addRoomInDirection(context, deepFreeze(far.dungeon), entranceId, 'N')
    expect(along.outcome).toEqual({
      kind: 'blocked',
      roomId: entranceId,
      blockedBy: { type: 'passage', id: passage.id },
    })

    const east = addRoomInDirection(context, far.dungeon, entranceId, 'E')
    const beside = addRoomInDirection(context, east.dungeon, east.outcome.roomId, 'N')
    const across = addRoomInDirection(context, beside.dungeon, beside.outcome.roomId, 'W')
    expect(across.outcome).toMatchObject({
      kind: 'blocked',
      blockedBy: { type: 'passage', id: passage.id },
    })
    expect(across.dungeon).toBe(beside.dungeon)
  })

  it('rejects a distance that is not a whole number of at least 1', () => {
    const { context, dungeon, entranceId } = createStart()
    for (const distance of [0, -1, 1.5, Number.NaN]) {
      expect(() => addRoomInDirection(context, dungeon, entranceId, 'N', distance)).toThrow(
        RangeError,
      )
    }
  })
})
