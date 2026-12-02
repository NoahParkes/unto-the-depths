import { describe, expect, it } from 'vitest'
import { createBlankRoom } from '../factories'
import { createSequentialIdGenerator } from '../ids'
import { validateDungeon } from '../validation/validate'
import type { CommandContext } from './context'
import { DEFAULT_HOSTILITY_TIER, createDungeon } from './createDungeon'

/**
 * Creates a command context whose IDs are predictable: `id-1`, `id-2` and so on.
 *
 * @returns A context for tests.
 */
function createContext(): CommandContext {
  return { newId: createSequentialIdGenerator() }
}

describe('createDungeon', () => {
  it('builds a valid dungeon with one empty entrance room at the origin and no passageways', () => {
    const dungeon = createDungeon(createContext())
    expect(validateDungeon(dungeon)).toEqual({ ok: true, dungeon, warnings: [] })
    expect(dungeon.rooms['id-2']).toEqual(createBlankRoom('id-2', { col: 0, row: 0 }))
    expect(dungeon.passageways).toEqual({})
  })

  it('takes the dungeon ID first and the entrance room ID second from the generator', () => {
    const dungeon = createDungeon(createContext())
    expect(dungeon.id).toBe('id-1')
    expect(dungeon.roomOrder).toEqual(['id-2'])
  })

  it('uses defaults when no options are given and applies the options when they are', () => {
    const defaults = createDungeon(createContext())
    expect(defaults.title).toBe('')
    expect(defaults.hostilityTier).toBe(DEFAULT_HOSTILITY_TIER)

    const custom = createDungeon(createContext(), { title: 'Echoing Cistern', hostilityTier: 0 })
    expect(custom.title).toBe('Echoing Cistern')
    expect(custom.hostilityTier).toBe(0)
  })

  it('rejects an invalid hostility tier', () => {
    for (const hostilityTier of [-1, 6, 2.5]) {
      expect(() => createDungeon(createContext(), { hostilityTier })).toThrow(RangeError)
    }
  })

  it('returns independent documents that share no objects', () => {
    const context = createContext()
    const first = createDungeon(context)
    const second = createDungeon(context)
    expect(second.id).not.toBe(first.id)
    expect(second.overview).not.toBe(first.overview)
  })
})
