import { describe, expect, it } from 'vitest'
import {
  createBlankFeature,
  createBlankOverview,
  createBlankPart,
  createBlankPassageway,
  createBlankRoom,
  createBlankSpecialRule,
} from './factories'
import { FEATURE_KINDS, FeatureSchema } from './schema/feature'
import { PART_KINDS, PartSchema } from './schema/part'
import { SpecialRuleSchema } from './schema/dungeon'

describe('createBlankRoom', () => {
  it('builds an empty lit room at the given cell', () => {
    expect(createBlankRoom('r1', { col: 2, row: -1 })).toEqual({
      id: 'r1',
      title: '',
      description: '',
      dark: false,
      cell: { col: 2, row: -1 },
      features: [],
    })
  })
})

describe('createBlankOverview', () => {
  it('returns a new empty overview on every call', () => {
    const first = createBlankOverview()
    expect(first).toEqual({ premise: '', adapting: '', specialRules: [] })
    expect(createBlankOverview()).not.toBe(first)
  })
})

describe('createBlankPassageway', () => {
  it('joins the two rooms in the order given, with empty signs', () => {
    expect(createBlankPassageway('p1', 'a', 'b')).toEqual({
      id: 'p1',
      ends: [
        { roomId: 'a', sign: { text: '', hints: [] } },
        { roomId: 'b', sign: { text: '', hints: [] } },
      ],
    })
  })
})

describe('createBlankFeature', () => {
  it('builds a valid blank feature of every kind', () => {
    for (const kind of FEATURE_KINDS) {
      const feature = createBlankFeature('f1', kind)
      expect(feature).toMatchObject({ id: 'f1', kind, title: '', text: '', parts: [] })
      expect(FeatureSchema.safeParse(feature).success).toBe(true)
    }
  })

  it('gives each kind its own starting values', () => {
    expect(createBlankFeature('f', 'encounter')).toMatchObject({ creatures: [] })
    expect(createBlankFeature('f', 'roomTrap')).toMatchObject({ hidden: 1 })
    expect(createBlankFeature('f', 'detail')).toMatchObject({ trapped: false })
  })

  it('returns a new parts list each time', () => {
    expect(createBlankFeature('a', 'detail').parts).not.toBe(
      createBlankFeature('b', 'detail').parts,
    )
  })
})

describe('createBlankPart', () => {
  it('builds a valid blank part of every kind', () => {
    for (const kind of PART_KINDS) {
      const part = createBlankPart('p1', kind)
      expect(part).toMatchObject({ id: 'p1', kind })
      expect(PartSchema.safeParse(part).success).toBe(true)
    }
  })

  it('starts checks with an ability and items with an empty name', () => {
    expect(createBlankPart('p', 'check')).toMatchObject({ check: { ability: 'MIGHT', tags: [] } })
    expect(createBlankPart('p', 'item')).toMatchObject({ name: '' })
  })

  it('returns new nested objects each time', () => {
    const first = createBlankPart('a', 'check')
    const second = createBlankPart('b', 'check')
    expect(first.kind === 'check' && second.kind === 'check' && first.check !== second.check).toBe(
      true,
    )
  })
})

describe('createBlankSpecialRule', () => {
  it('builds an empty valid special rule', () => {
    const rule = createBlankSpecialRule('s1')
    expect(rule).toEqual({ id: 's1', title: '', text: '' })
    expect(SpecialRuleSchema.safeParse(rule).success).toBe(true)
  })
})
