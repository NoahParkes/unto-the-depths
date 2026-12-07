import { describe, expect, it } from 'vitest'
import { HOSTILITY_OPTIONS } from './hostilityOptions.ts'

describe('HOSTILITY_OPTIONS', () => {
  it('offers tiers 0 to 5 with their default target numbers, naming the First Day', () => {
    expect(HOSTILITY_OPTIONS.map((option) => option.tier)).toEqual([0, 1, 2, 3, 4, 5])
    expect(HOSTILITY_OPTIONS[0]?.label).toBe('Tier 0 (First Day): default target number 10')
    expect(HOSTILITY_OPTIONS[1]?.label).toBe('Tier 1: default target number 12')
    expect(HOSTILITY_OPTIONS[5]?.label).toBe('Tier 5: default target number 20')
  })
})
