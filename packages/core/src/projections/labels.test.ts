import { describe, expect, it } from 'vitest'
import { DIRECTIONS } from '../grid'
import { createBlankFeature } from '../factories'
import type { Feature } from '../schema/feature'
import { DIRECTION_NAMES, featureLabel } from './labels'

describe('DIRECTION_NAMES', () => {
  it('names every direction with a different name', () => {
    expect(DIRECTION_NAMES.N).toBe('North')
    expect(new Set(DIRECTIONS.map((direction) => DIRECTION_NAMES[direction])).size).toBe(
      DIRECTIONS.length,
    )
  })
})

describe('featureLabel', () => {
  it('labels encounters, room traps and trapped details, but not plain details', () => {
    const trappedDetail: Feature = {
      id: 'd',
      kind: 'detail',
      title: '',
      text: '',
      parts: [],
      trapped: true,
    }
    expect(featureLabel(createBlankFeature('e', 'encounter'))).toBe('Encounter')
    expect(featureLabel(createBlankFeature('t', 'roomTrap'))).toBe('Room Trap')
    expect(featureLabel(trappedDetail)).toBe('Detail Trap')
    expect(featureLabel(createBlankFeature('d', 'detail'))).toBeUndefined()
  })
})
