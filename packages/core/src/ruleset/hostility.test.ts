import { describe, expect, it } from 'vitest'
import {
  assertHostilityTier,
  isFirstDay,
  resolveCheckTarget,
  targetNumberForTier,
} from './hostility'

describe('targetNumberForTier', () => {
  it('starts at 10 and rises by 2 per tier up to 20', () => {
    expect([0, 1, 2, 3, 4, 5].map(targetNumberForTier)).toEqual([10, 12, 14, 16, 18, 20])
  })

  it('rejects tiers that are out of range or not whole numbers', () => {
    for (const tier of [-1, 6, 2.5, Number.NaN]) {
      expect(() => targetNumberForTier(tier)).toThrow(RangeError)
    }
  })
})

describe('isFirstDay', () => {
  it('is true only for tier 0', () => {
    expect(isFirstDay(0)).toBe(true)
    expect(isFirstDay(1)).toBe(false)
  })
})

describe('resolveCheckTarget', () => {
  it('uses the check own target when it has one, and the tier default otherwise', () => {
    expect(resolveCheckTarget({ ability: 'MIGHT', target: 16, tags: [] }, 0)).toBe(16)
    expect(resolveCheckTarget({ ability: 'MIGHT', tags: [] }, 0)).toBe(10)
    expect(resolveCheckTarget({ ability: 'MIGHT', tags: [] }, 3)).toBe(16)
  })
})

describe('assertHostilityTier', () => {
  it('accepts every valid tier and rejects anything else', () => {
    for (const tier of [0, 1, 2, 3, 4, 5]) {
      expect(() => assertHostilityTier(tier)).not.toThrow()
    }
    for (const tier of [-1, 6, 0.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => assertHostilityTier(tier)).toThrow(RangeError)
    }
  })
})
