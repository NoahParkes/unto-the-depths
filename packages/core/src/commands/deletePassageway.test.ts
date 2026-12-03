import { describe, expect, it } from 'vitest'
import { getEntranceId } from '../queries/rooms'
import { createTestContext } from '../testing/context'
import { createRowDungeonFixture } from '../testing/fixtures'
import { deepFreeze } from '../testing/freeze'
import { validateDungeon } from '../validation/validate'
import { addRoomInDirection } from './addRoomInDirection'
import { createDungeon } from './createDungeon'
import { deletePassageway } from './deletePassageway'

describe('deletePassageway', () => {
  it('removes only that passageway, keeps both rooms and reports the rooms that are cut off', () => {
    const start = deepFreeze(createRowDungeonFixture(5))
    const { dungeon, outcome } = deletePassageway(start, 'p2')

    expect(Object.keys(dungeon.passageways)).toEqual(['p1', 'p3', 'p4'])
    expect(dungeon.rooms).toBe(start.rooms)
    expect(dungeon.roomOrder).toBe(start.roomOrder)
    expect(outcome).toEqual({
      kind: 'deleted',
      passageId: 'p2',
      roomIds: ['r2', 'r3'],
      unreachableRoomIds: ['r3', 'r4', 'r5'],
    })
    expect(validateDungeon(dungeon).ok).toBe(true)
  })

  it('reports nobody cut off when the rooms are still connected by another route', () => {
    const context = createTestContext()
    const start = createDungeon(context)
    const east = addRoomInDirection(context, start, getEntranceId(start), 'E')
    const south = addRoomInDirection(context, east.dungeon, east.outcome.roomId, 'S')
    const west = addRoomInDirection(context, south.dungeon, south.outcome.roomId, 'W')
    const loop = deepFreeze(
      addRoomInDirection(context, west.dungeon, west.outcome.roomId, 'N').dungeon,
    )

    const passageId = Object.keys(loop.passageways)[0]
    if (passageId === undefined) throw new Error('The loop should contain passageways')
    const { dungeon, outcome } = deletePassageway(loop, passageId)

    expect(Object.keys(dungeon.passageways)).toHaveLength(3)
    expect(outcome.unreachableRoomIds).toEqual([])
  })

  it('throws for a passageway that does not exist, including names inherited from Object', () => {
    const start = deepFreeze(createRowDungeonFixture(3))
    expect(() => deletePassageway(start, 'ghost')).toThrow(RangeError)
    expect(() => deletePassageway(start, 'constructor')).toThrow(RangeError)
  })
})
