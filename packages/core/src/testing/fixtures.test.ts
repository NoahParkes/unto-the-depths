import { describe, expect, it } from 'vitest'
import { validateDungeon } from '../validation/validate'
import { createRowDungeonFixture } from './fixtures'

describe('createRowDungeonFixture', () => {
  it('builds a valid row of rooms joined by passageways', () => {
    const dungeon = createRowDungeonFixture(5)
    expect(dungeon.roomOrder).toEqual(['r1', 'r2', 'r3', 'r4', 'r5'])
    expect(Object.keys(dungeon.passageways)).toEqual(['p1', 'p2', 'p3', 'p4'])
    expect(validateDungeon(dungeon)).toEqual({ ok: true, dungeon, warnings: [] })
  })

  it('builds a single room with no passageways', () => {
    const dungeon = createRowDungeonFixture(1)
    expect(dungeon.roomOrder).toEqual(['r1'])
    expect(dungeon.passageways).toEqual({})
    expect(validateDungeon(dungeon).ok).toBe(true)
  })
})
