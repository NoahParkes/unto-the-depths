import * as fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { TEST_TIME } from '../testing/bundles'
import { PROPERTY_OPTIONS, buildDungeon, movesArbitrary } from '../testing/moves'
import { createBundle } from './createBundle'
import { readBundle } from './readBundle'

describe('bundle properties', () => {
  it('give back an equal dungeon after a round trip, for any dungeon built from commands', () => {
    fc.assert(
      fc.property(movesArbitrary, (moves) => {
        const original = buildDungeon(moves)
        const bytes = createBundle({
          scope: 'dungeon',
          dungeons: [original],
          exportedAt: TEST_TIME,
          appVersion: 'test',
        })

        const result = readBundle(bytes)

        expect(result.ok).toBe(true)
        if (!result.ok) return
        const entry = result.dungeons[0]
        expect(entry?.result.ok).toBe(true)
        if (entry?.result.ok) expect(entry.result.dungeon).toEqual(original)
      }),
      PROPERTY_OPTIONS,
    )
  })
})
