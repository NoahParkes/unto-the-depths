import { describe, expect, it } from 'vitest'
import { buildDungeon } from './moves'

describe('buildDungeon', () => {
  it('returns a dungeon with only its entrance room when given no moves', () => {
    const dungeon = buildDungeon([])
    expect(dungeon.roomOrder).toHaveLength(1)
    expect(Object.keys(dungeon.passageways)).toHaveLength(0)
  })

  it('applies moves from the room picked by index, so a loop of four rooms can be built', () => {
    const dungeon = buildDungeon([
      { pick: 0, direction: 'E' },
      { pick: 1, direction: 'S' },
      { pick: 2, direction: 'W' },
      { pick: 3, direction: 'N' },
    ])
    expect(dungeon.roomOrder).toHaveLength(4)
    expect(Object.keys(dungeon.passageways)).toHaveLength(4)
  })

  it('applies a distance, so rooms can be placed several cells away', () => {
    const dungeon = buildDungeon([{ pick: 0, direction: 'N', distance: 3 }])
    expect(Object.values(dungeon.rooms).map((room) => room.cell)).toContainEqual({
      col: 0,
      row: -3,
    })
  })
})
