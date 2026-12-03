import { describe, expect, it } from 'vitest'
import {
  createDungeonFixture,
  createLooseRoomDungeonFixture,
  createPassageFixture,
  createRoomFixture,
  createRowDungeonFixture,
} from '../testing/fixtures'
import { findUnreachableRoomIds } from './graph'

describe('findUnreachableRoomIds', () => {
  it('returns nothing when every room can be reached from the entrance', () => {
    expect(findUnreachableRoomIds(createRowDungeonFixture(4))).toEqual([])
  })

  it('lists the rooms with no route, in table order', () => {
    const dungeon = createLooseRoomDungeonFixture()
    expect(findUnreachableRoomIds(dungeon)).toEqual(['r3'])

    dungeon.roomOrder.push('r4')
    dungeon.rooms['r4'] = createRoomFixture('r4', { col: 6, row: 5 })
    expect(findUnreachableRoomIds(dungeon)).toEqual(['r3', 'r4'])
  })

  it('finds rooms reached through other rooms, whichever end of a passageway is listed first', () => {
    const dungeon = createDungeonFixture()
    dungeon.roomOrder.push('r3')
    dungeon.rooms['r3'] = createRoomFixture('r3', { col: 0, row: -2 })
    dungeon.passageways['p2'] = createPassageFixture('p2', 'r3', 'r2')
    expect(findUnreachableRoomIds(dungeon)).toEqual([])
  })

  it('returns nothing when the entrance does not exist', () => {
    expect(findUnreachableRoomIds({ ...createDungeonFixture(), roomOrder: ['ghost'] })).toEqual([])
  })
})
