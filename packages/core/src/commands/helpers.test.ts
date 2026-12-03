import { describe, expect, it } from 'vitest'
import { createBlankPassageway, createBlankRoom } from '../factories'
import { createDungeonFixture } from '../testing/fixtures'
import { deepFreeze } from '../testing/freeze'
import { withPassageway, withRoom, withRoomOrder } from './helpers'

describe('withRoom', () => {
  it('adds the room to the table and the end of the room order, sharing everything else', () => {
    const dungeon = deepFreeze(createDungeonFixture())
    const room = createBlankRoom('r3', { col: 1, row: 0 })

    const result = withRoom(dungeon, room)

    expect(result.rooms['r3']).toBe(room)
    expect(result.roomOrder).toEqual(['r1', 'r2', 'r3'])
    expect(result.passageways).toBe(dungeon.passageways)
  })
})

describe('withPassageway', () => {
  it('adds the passageway to the table, sharing everything else', () => {
    const dungeon = deepFreeze(createDungeonFixture())
    const passage = createBlankPassageway('p2', 'r1', 'r2')

    const result = withPassageway(dungeon, passage)

    expect(result.passageways['p2']).toBe(passage)
    expect(result.rooms).toBe(dungeon.rooms)
    expect(result.roomOrder).toBe(dungeon.roomOrder)
  })
})

describe('withRoomOrder', () => {
  it('replaces the room order, sharing everything else', () => {
    const dungeon = deepFreeze(createDungeonFixture())

    const result = withRoomOrder(dungeon, ['r2', 'r1'])

    expect(result.roomOrder).toEqual(['r2', 'r1'])
    expect(result.rooms).toBe(dungeon.rooms)
    expect(result.passageways).toBe(dungeon.passageways)
  })
})
