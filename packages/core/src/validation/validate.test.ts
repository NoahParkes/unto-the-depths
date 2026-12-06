import { describe, expect, it } from 'vitest'
import {
  createDungeonFixture,
  createPassageFixture,
  createRoomFixture,
  createRowDungeonFixture,
} from '../testing/fixtures'
import { codesOf, pathsOf } from '../testing/issues'
import { validateDungeon } from './validate'

describe('validateDungeon', () => {
  it('accepts a valid dungeon with no warnings', () => {
    const dungeon = createDungeonFixture()
    expect(validateDungeon(dungeon)).toEqual({ ok: true, dungeon, warnings: [] })
  })

  it('reports schema problems with their paths', () => {
    const result = validateDungeon({ ...createDungeonFixture(), hostilityTier: 9 })
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(codesOf(result.issues)).toEqual(['schema-invalid'])
      expect(pathsOf(result.issues)).toEqual([['hostilityTier']])
    }
  })

  it('does not throw on input of any shape', () => {
    for (const input of [undefined, null, 42, 'text', [], {}, { rooms: 'x' }]) {
      expect(validateDungeon(input).ok).toBe(false)
    }
  })

  it('reports every integrity error at once', () => {
    const dungeon = createDungeonFixture()
    dungeon.rooms['r2'] = createRoomFixture('r2', { col: 0, row: 0 })
    dungeon.passageways['p2'] = createPassageFixture('p2', 'r2', 'r1')
    const result = validateDungeon(dungeon)
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(new Set(codesOf(result.issues))).toEqual(
        new Set(['room-overlap', 'passage-not-aligned', 'passage-duplicate']),
      )
    }
  })

  it('treats an unreachable room as a warning, not an error', () => {
    const dungeon = createDungeonFixture()
    dungeon.roomOrder.push('r3')
    dungeon.rooms['r3'] = createRoomFixture('r3', { col: 5, row: 5 })
    const result = validateDungeon(dungeon)
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(codesOf(result.warnings)).toEqual(['room-unreachable'])
    }
  })

  it('accepts a long passageway across empty cells but rejects one that skips a room', () => {
    const long = createDungeonFixture()
    long.rooms['r2'] = createRoomFixture('r2', { col: 0, row: -3 })
    expect(validateDungeon(long).ok).toBe(true)

    const skipping = createRowDungeonFixture(3)
    skipping.passageways['p3'] = createPassageFixture('p3', 'r1', 'r3')
    const result = validateDungeon(skipping)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(codesOf(result.issues)).toContain('passage-blocked')
  })
})
