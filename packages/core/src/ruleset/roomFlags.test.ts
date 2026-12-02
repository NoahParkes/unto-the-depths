import { describe, expect, it } from 'vitest'
import type { Feature, FeatureKind } from '../schema/feature'
import { createRoomFixture } from '../testing/fixtures'
import { formatRoomFlags, getRoomFlags, hasFeatureOfKind } from './roomFlags'

/**
 * Builds a feature of the given kind. Detail features are trapped, so tests can confirm
 * that a trapped detail is not treated as a room trap.
 *
 * @param kind The kind of feature to build.
 * @returns A feature fixture.
 */
function createFeature(kind: FeatureKind): Feature {
  const base = { id: `f-${kind}`, title: '', text: '', parts: [] }
  switch (kind) {
    case 'encounter':
      return { ...base, kind, creatures: [] }
    case 'roomTrap':
      return { ...base, kind, hidden: 1 }
    case 'detail':
      return { ...base, kind, trapped: true }
  }
}

const CELL = { col: 0, row: 0 }

describe('hasFeatureOfKind', () => {
  it('finds a feature of the given kind and nothing else', () => {
    const features = [createFeature('detail'), createFeature('encounter')]
    expect(hasFeatureOfKind(features, 'encounter')).toBe(true)
    expect(hasFeatureOfKind(features, 'roomTrap')).toBe(false)
    expect(hasFeatureOfKind([], 'detail')).toBe(false)
  })
})

describe('getRoomFlags', () => {
  it('takes darkness from the room', () => {
    expect(getRoomFlags(createRoomFixture('r', CELL, { dark: true })).dark).toBe(true)
    expect(getRoomFlags(createRoomFixture('r', CELL, { dark: false })).dark).toBe(false)
  })

  it('sets the trap and encounter flags from room traps and encounters', () => {
    const room = createRoomFixture('r', CELL, {
      dark: false,
      features: [createFeature('roomTrap'), createFeature('encounter')],
    })
    expect(getRoomFlags(room)).toEqual({ dark: false, trap: true, encounter: true })
  })

  it('does not treat a trapped detail as a room trap', () => {
    const room = createRoomFixture('r', CELL, { dark: false, features: [createFeature('detail')] })
    expect(getRoomFlags(room)).toEqual({ dark: false, trap: false, encounter: false })
  })
})

describe('formatRoomFlags', () => {
  it('prints the letters in the order D, T, E, as adventures do', () => {
    expect(formatRoomFlags({ dark: true, trap: true, encounter: false })).toBe('(D,T)')
    expect(formatRoomFlags({ dark: true, trap: false, encounter: true })).toBe('(D,E)')
    expect(formatRoomFlags({ dark: true, trap: true, encounter: true })).toBe('(D,T,E)')
    expect(formatRoomFlags({ dark: false, trap: true, encounter: false })).toBe('(T)')
    expect(formatRoomFlags({ dark: false, trap: false, encounter: true })).toBe('(E)')
  })

  it('prints nothing when no flag is set', () => {
    expect(formatRoomFlags({ dark: false, trap: false, encounter: false })).toBe('')
  })
})
