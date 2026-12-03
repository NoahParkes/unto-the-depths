import { describe, expect, it } from 'vitest'
import { DIRECTIONS, cellsEqual, opposite, step } from '../grid'
import { findPassageBetween, getEntranceId, requireRoom } from '../queries/rooms'
import { createTestContext } from '../testing/context'
import { deepFreeze } from '../testing/freeze'
import { validateDungeon } from '../validation/validate'
import { addRoomInDirection } from './addRoomInDirection'
import { createDungeon } from './createDungeon'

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
})
