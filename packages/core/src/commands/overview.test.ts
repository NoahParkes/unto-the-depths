import { describe, expect, it } from 'vitest'
import type { Dungeon } from '../schema/dungeon'
import { createTestContext } from '../testing/context'
import { createRowDungeonFixture } from '../testing/fixtures'
import { deepFreeze } from '../testing/freeze'
import { validateDungeon } from '../validation/validate'
import {
  addSpecialRule,
  moveSpecialRule,
  removeSpecialRule,
  updateOverview,
  updateSpecialRule,
} from './overview'

/**
 * Creates a frozen dungeon with an overview and three special rules, `s1` to `s3`.
 * Freezing means any attempt by a command to modify it throws.
 *
 * @returns The dungeon.
 */
function createStart(): Dungeon {
  return deepFreeze({
    ...createRowDungeonFixture(1),
    overview: {
      premise: 'A ship floats into a harbor.',
      adapting: '',
      specialRules: [
        { id: 's1', title: 'The Rats Guide It', text: 'Small creatures.' },
        { id: 's2', title: 'Crewmates', text: 'Guards and prisoners.' },
        { id: 's3', title: 'Equipment', text: 'Two swords.' },
      ],
    },
  })
}

/**
 * Lists the special rule IDs, for concise assertions.
 *
 * @param dungeon The dungeon to read.
 * @returns The IDs in order.
 */
function ruleIds(dungeon: Dungeon): string[] {
  return dungeon.overview.specialRules.map((rule) => rule.id)
}

describe('updateOverview', () => {
  it('changes the premise and the adapting notes, sharing the special rules', () => {
    const start = createStart()
    const result = updateOverview(start, { premise: 'New premise.', adapting: 'Make it a ruin.' })
    expect(result.overview).toMatchObject({ premise: 'New premise.', adapting: 'Make it a ruin.' })
    expect(result.overview.specialRules).toBe(start.overview.specialRules)
    expect(result.rooms).toBe(start.rooms)
    expect(validateDungeon(result).ok).toBe(true)
  })

  it('returns the very same dungeon when nothing would change, ignoring other fields', () => {
    const start = createStart()
    expect(updateOverview(start, {})).toBe(start)
    expect(updateOverview(start, { premise: 'A ship floats into a harbor.' })).toBe(start)
    const untyped = { premise: 'A ship floats into a harbor.', specialRules: [] }
    expect(updateOverview(start, untyped)).toBe(start)
  })
})

describe('addSpecialRule', () => {
  it('appends a blank rule with a generated ID, or inserts it at a position', () => {
    const start = createStart()
    const appended = addSpecialRule(createTestContext(), start)
    expect(appended.ruleId).toBe('id-1')
    expect(ruleIds(appended.dungeon)).toEqual(['s1', 's2', 's3', 'id-1'])
    expect(appended.dungeon.overview.specialRules.at(-1)).toEqual({
      id: 'id-1',
      title: '',
      text: '',
    })
    expect(validateDungeon(appended.dungeon).ok).toBe(true)

    const inserted = addSpecialRule(createTestContext(), start, 1)
    expect(ruleIds(inserted.dungeon)).toEqual(['s1', 'id-1', 's2', 's3'])
  })

  it('throws for a position outside the list', () => {
    expect(() => addSpecialRule(createTestContext(), createStart(), 4)).toThrow(RangeError)
  })
})

describe('removeSpecialRule', () => {
  it('removes only that rule, and throws for an unknown one', () => {
    const start = createStart()
    const result = removeSpecialRule(start, 's2')
    expect(ruleIds(result)).toEqual(['s1', 's3'])
    expect(result.overview.specialRules[0]).toBe(start.overview.specialRules[0])
    expect(validateDungeon(result).ok).toBe(true)
    expect(() => removeSpecialRule(start, 'ghost')).toThrow(RangeError)
  })
})

describe('moveSpecialRule', () => {
  it('moves a rule, returns the very same dungeon when it is already there, and rejects positions outside the list', () => {
    const start = createStart()
    expect(ruleIds(moveSpecialRule(start, 's1', 2))).toEqual(['s2', 's3', 's1'])
    expect(moveSpecialRule(start, 's2', 1)).toBe(start)
    expect(() => moveSpecialRule(start, 's2', 3)).toThrow(RangeError)
  })
})

describe('updateSpecialRule', () => {
  it('changes the title and text of one rule, sharing the others', () => {
    const start = createStart()
    const result = updateSpecialRule(start, 's2', { title: 'Crew', text: 'Settled.' })
    expect(result.overview.specialRules[1]).toEqual({ id: 's2', title: 'Crew', text: 'Settled.' })
    expect(result.overview.specialRules[0]).toBe(start.overview.specialRules[0])
    expect(validateDungeon(result).ok).toBe(true)
  })

  it('returns the very same dungeon when nothing would change', () => {
    const start = createStart()
    expect(updateSpecialRule(start, 's2', {})).toBe(start)
    expect(updateSpecialRule(start, 's2', { title: 'Crewmates' })).toBe(start)
  })

  it('throws for an unknown rule, or a value that would make the rule invalid', () => {
    const start = createStart()
    expect(() => updateSpecialRule(start, 'ghost', { title: 'x' })).toThrow(RangeError)
    expect(() => updateSpecialRule(start, 's1', { title: null } as never)).toThrow(RangeError)
  })
})
