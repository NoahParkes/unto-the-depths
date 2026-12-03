import { describe, expect, it } from 'vitest'
import { createRowDungeonFixture } from '../testing/fixtures'
import { deepFreeze } from '../testing/freeze'
import { validateDungeon } from '../validation/validate'
import { updateDungeon } from './updateDungeon'

/**
 * Creates a frozen two-room dungeon titled `Fixture Dungeon` at hostility tier 0.
 * Freezing means any attempt by a command to modify it throws.
 *
 * @returns The dungeon.
 */
function createStart() {
  return deepFreeze(createRowDungeonFixture(2))
}

describe('updateDungeon', () => {
  it('changes the title and the hostility tier, sharing everything else', () => {
    const start = createStart()
    const result = updateDungeon(start, { title: 'Echoing Cistern', hostilityTier: 3 })
    expect(result).toMatchObject({ title: 'Echoing Cistern', hostilityTier: 3 })
    expect(result.rooms).toBe(start.rooms)
    expect(result.passageways).toBe(start.passageways)
    expect(validateDungeon(result).ok).toBe(true)
  })

  it('returns the very same dungeon when nothing would change', () => {
    const start = createStart()
    expect(updateDungeon(start, {})).toBe(start)
    expect(updateDungeon(start, { title: 'Fixture Dungeon', hostilityTier: 0 })).toBe(start)
  })

  it('ignores fields that cannot be edited this way', () => {
    const start = createStart()
    const untyped = { title: 'Fixture Dungeon', id: 'hacked', roomOrder: [], rooms: {} }
    expect(updateDungeon(start, untyped)).toBe(start)
  })

  it('throws for a hostility tier out of range or not whole, or a title that would be removed', () => {
    const start = createStart()
    for (const hostilityTier of [6, -1, 2.5]) {
      expect(() => updateDungeon(start, { hostilityTier })).toThrow(RangeError)
    }
    expect(() => updateDungeon(start, { title: null } as never)).toThrow(RangeError)
  })
})
