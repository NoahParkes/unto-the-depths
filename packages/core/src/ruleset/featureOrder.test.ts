import { describe, expect, it } from 'vitest'
import { createBlankFeature } from '../factories'
import { FEATURE_KINDS } from '../schema/feature'
import { deepFreeze } from '../testing/freeze'
import { FEATURE_DISPLAY_RANK, sortFeaturesForDisplay } from './featureOrder'

describe('FEATURE_DISPLAY_RANK', () => {
  it('ranks every kind, in the order the kinds are offered', () => {
    const ranks = FEATURE_KINDS.map((kind) => FEATURE_DISPLAY_RANK[kind])
    expect(ranks).toEqual([...ranks].sort((a, b) => a - b))
    expect(new Set(ranks).size).toBe(FEATURE_KINDS.length)
  })
})

describe('sortFeaturesForDisplay', () => {
  it('puts encounters first, then room traps, then details, keeping stored order within a kind', () => {
    const features = deepFreeze([
      createBlankFeature('d1', 'detail'),
      createBlankFeature('t1', 'roomTrap'),
      createBlankFeature('e1', 'encounter'),
      createBlankFeature('d2', 'detail'),
      createBlankFeature('e2', 'encounter'),
    ])
    expect(sortFeaturesForDisplay(features).map((feature) => feature.id)).toEqual([
      'e1',
      'e2',
      't1',
      'd1',
      'd2',
    ])
  })

  it('returns a new list and does not modify its input', () => {
    const features = deepFreeze([createBlankFeature('d1', 'detail')])
    expect(sortFeaturesForDisplay(features)).not.toBe(features)
  })
})
