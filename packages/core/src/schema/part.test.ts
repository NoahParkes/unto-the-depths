import { describe, expect, it } from 'vitest'
import type { Check } from './check'
import { PART_KINDS, PartSchema, type Part, type PartKind } from './part'

const CHECK: Check = { ability: 'AGILITY', skill: 'ACROBATICS', target: 14, tags: ['SLOW'] }

/**
 * One valid example of every part kind. Typed as a Record so that adding a new kind
 * makes this file fail to compile until an example is added.
 */
const EXAMPLES: Record<PartKind, Part> = {
  note: { id: 'p1', kind: 'note', text: 'A rusted door.' },
  check: { id: 'p2', kind: 'check', check: CHECK },
  trigger: { id: 'p3', kind: 'trigger', text: 'The floor gives way.', check: CHECK },
  effect: { id: 'p4', kind: 'effect', text: 'Take 1d4 damage.' },
  disarm: { id: 'p5', kind: 'disarm', text: 'Wedge the planks.' },
  item: { id: 'p6', kind: 'item', name: 'torch', text: 'd6', value: 1 },
}

describe('PartSchema', () => {
  it('accepts an example of every part kind, including blank text', () => {
    for (const part of Object.values(EXAMPLES)) {
      expect(PartSchema.safeParse(part).success).toBe(true)
    }
    expect(PartSchema.safeParse({ id: 'p7', kind: 'note', text: '' }).success).toBe(true)
    expect(PartSchema.safeParse({ id: 'p8', kind: 'item', name: '' }).success).toBe(true)
  })

  it('rejects an unknown kind', () => {
    expect(PartSchema.safeParse({ id: 'p1', kind: 'riddle', text: 'x' }).success).toBe(false)
  })

  it('rejects parts that are missing a required field', () => {
    expect(PartSchema.safeParse({ id: 'p1', kind: 'check' }).success).toBe(false)
    expect(PartSchema.safeParse({ id: 'p1', kind: 'trigger' }).success).toBe(false)
    expect(PartSchema.safeParse({ id: 'p1', kind: 'item' }).success).toBe(false)
    expect(PartSchema.safeParse({ kind: 'note', text: 'x' }).success).toBe(false)
  })

  it('rejects fields that belong to a different kind, and invalid item values', () => {
    expect(PartSchema.safeParse({ ...EXAMPLES.note, check: CHECK }).success).toBe(false)
    expect(PartSchema.safeParse({ ...EXAMPLES.item, value: -1 }).success).toBe(false)
    expect(PartSchema.safeParse({ ...EXAMPLES.item, value: 2.5 }).success).toBe(false)
  })
})

describe('PART_KINDS', () => {
  it('lists every kind once, in the order they are offered', () => {
    expect(PART_KINDS).toEqual(['note', 'check', 'trigger', 'effect', 'disarm', 'item'])
  })
})
