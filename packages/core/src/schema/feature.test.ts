import { describe, expect, it } from 'vitest'
import { FEATURE_KINDS, FeatureSchema, type Feature, type FeatureKind } from './feature'
import { validateDungeon } from '../validation/validate'
import { createFeatureDungeonFixture } from '../testing/fixtures'

/**
 * One valid example of every feature kind. Typed as a Record so that adding a new kind
 * makes this file fail to compile until an example is added.
 */
const EXAMPLES: Record<FeatureKind, Feature> = {
  encounter: {
    id: 'f1',
    kind: 'encounter',
    title: 'Sickly Crocodiles',
    text: 'Lounging anemically in the darkness.',
    parts: [],
    creatures: [{ name: 'Sickly Crocodile', count: 2 }],
  },
  roomTrap: {
    id: 'f2',
    kind: 'roomTrap',
    title: 'Well of Filth',
    text: 'The pool at the center is very deep.',
    parts: [{ id: 'p1', kind: 'trigger', text: 'A commoner is pulled down.' }],
    hidden: 2,
  },
  detail: { id: 'f3', kind: 'detail', title: '', text: '', parts: [], trapped: false },
}

describe('FeatureSchema', () => {
  it('accepts an example of every feature kind, including blank text', () => {
    for (const feature of Object.values(EXAMPLES)) {
      expect(FeatureSchema.safeParse(feature).success).toBe(true)
    }
  })

  it('accepts creatures given only by name, or with a count and a statblock link', () => {
    const creatures = [{ name: 'Rat Swarm' }, { name: 'Siren', count: 1, creatureId: 'c1' }]
    expect(FeatureSchema.safeParse({ ...EXAMPLES.encounter, creatures }).success).toBe(true)
  })

  it('rejects an unknown kind and a missing kind-specific field', () => {
    const base = { id: 'f', title: '', text: '', parts: [] }
    expect(FeatureSchema.safeParse({ ...EXAMPLES.detail, kind: 'riddle' }).success).toBe(false)
    expect(FeatureSchema.safeParse({ ...base, kind: 'encounter' }).success).toBe(false)
    expect(FeatureSchema.safeParse({ ...base, kind: 'roomTrap' }).success).toBe(false)
    expect(FeatureSchema.safeParse({ ...base, kind: 'detail' }).success).toBe(false)
  })

  it('rejects fields from another kind and invalid values', () => {
    expect(FeatureSchema.safeParse({ ...EXAMPLES.detail, hidden: 2 }).success).toBe(false)
    expect(FeatureSchema.safeParse({ ...EXAMPLES.roomTrap, hidden: 0 }).success).toBe(false)
    expect(FeatureSchema.safeParse({ ...EXAMPLES.roomTrap, hidden: 1.5 }).success).toBe(false)
    const badCount = [{ name: 'Rat', count: 0 }]
    expect(FeatureSchema.safeParse({ ...EXAMPLES.encounter, creatures: badCount }).success).toBe(
      false,
    )
    const noName = [{ name: '' }]
    expect(FeatureSchema.safeParse({ ...EXAMPLES.encounter, creatures: noName }).success).toBe(
      false,
    )
  })

  it('rejects a feature that contains an invalid part', () => {
    const parts = [{ id: 'p1', kind: 'riddle' }]
    expect(FeatureSchema.safeParse({ ...EXAMPLES.detail, parts }).success).toBe(false)
  })
})

describe('FEATURE_KINDS', () => {
  it('lists every kind once, in the order they are offered', () => {
    expect(FEATURE_KINDS).toEqual(['encounter', 'roomTrap', 'detail'])
  })
})

describe('createFeatureDungeonFixture', () => {
  it('builds a valid dungeon whose first room has three features', () => {
    const dungeon = createFeatureDungeonFixture()
    expect(dungeon.rooms['r1']?.features.map((feature) => feature.id)).toEqual(['fa', 'fb', 'fc'])
    expect(validateDungeon(dungeon)).toEqual({ ok: true, dungeon, warnings: [] })
  })
})
