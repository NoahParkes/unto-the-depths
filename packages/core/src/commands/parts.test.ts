import { describe, expect, it } from 'vitest'
import type { Check } from '../schema/check'
import type { Dungeon } from '../schema/dungeon'
import { PART_KINDS, type Part } from '../schema/part'
import { createTestContext } from '../testing/context'
import { createFeatureDungeonFixture } from '../testing/fixtures'
import { deepFreeze } from '../testing/freeze'
import { validateDungeon } from '../validation/validate'
import { addPart, movePart, removePart, updatePart } from './parts'

/**
 * Creates a frozen dungeon whose first room has a detail `fa` with parts `pa1` to `pa3` and a room
 * trap `fb` with parts `pb1` and `pb2`. Freezing means any attempt by a command to modify it throws.
 *
 * @returns The dungeon.
 */
function createStart(): Dungeon {
  return deepFreeze(createFeatureDungeonFixture())
}

/**
 * Lists the part IDs of a feature in the first room, for concise assertions.
 *
 * @param dungeon The dungeon to read.
 * @param featureId The feature to look in.
 * @returns The part IDs in order.
 */
function partIds(dungeon: Dungeon, featureId: string): string[] {
  const feature = dungeon.rooms['r1']?.features.find((candidate) => candidate.id === featureId)
  return feature?.parts.map((part) => part.id) ?? []
}

/**
 * Finds a part of a feature in the first room.
 *
 * @param dungeon The dungeon to read.
 * @param featureId The feature to look in.
 * @param partId The part to find.
 * @returns The part, or undefined if there is none.
 */
function findPart(dungeon: Dungeon, featureId: string, partId: string): Part | undefined {
  const feature = dungeon.rooms['r1']?.features.find((candidate) => candidate.id === featureId)
  return feature?.parts.find((candidate) => candidate.id === partId)
}

describe('addPart', () => {
  it('appends a blank part of every kind and returns its ID', () => {
    const start = createStart()
    for (const kind of PART_KINDS) {
      const { dungeon, partId } = addPart(createTestContext(), start, 'r1', 'fa', kind)
      expect(partId).toBe('id-1')
      expect(partIds(dungeon, 'fa')).toEqual(['pa1', 'pa2', 'pa3', 'id-1'])
      expect(findPart(dungeon, 'fa', 'id-1')).toMatchObject({ kind })
      expect(dungeon.rooms['r1']?.features[1]).toBe(start.rooms['r1']?.features[1])
      expect(validateDungeon(dungeon).ok).toBe(true)
    }
  })

  it('inserts at the given position', () => {
    const { dungeon } = addPart(createTestContext(), createStart(), 'r1', 'fa', 'note', 1)
    expect(partIds(dungeon, 'fa')).toEqual(['pa1', 'id-1', 'pa2', 'pa3'])
  })

  it('throws for an unknown room or feature, or a position outside the list', () => {
    const start = createStart()
    expect(() => addPart(createTestContext(), start, 'ghost', 'fa', 'note')).toThrow(RangeError)
    expect(() => addPart(createTestContext(), start, 'r1', 'ghost', 'note')).toThrow(RangeError)
    expect(() => addPart(createTestContext(), start, 'r1', 'fa', 'note', 4)).toThrow(RangeError)
  })
})

describe('removePart', () => {
  it('removes only that part and shares the others', () => {
    const start = createStart()
    const result = removePart(start, 'r1', 'fa', 'pa2')
    expect(partIds(result, 'fa')).toEqual(['pa1', 'pa3'])
    expect(findPart(result, 'fa', 'pa1')).toBe(findPart(start, 'fa', 'pa1'))
    expect(validateDungeon(result).ok).toBe(true)
  })

  it('throws for an unknown part, feature or room', () => {
    const start = createStart()
    expect(() => removePart(start, 'r1', 'fa', 'ghost')).toThrow(RangeError)
    expect(() => removePart(start, 'r1', 'ghost', 'pa1')).toThrow(RangeError)
    expect(() => removePart(start, 'ghost', 'fa', 'pa1')).toThrow(RangeError)
  })
})

describe('movePart', () => {
  it('moves a part to a new position', () => {
    expect(partIds(movePart(createStart(), 'r1', 'fa', 'pa1', 2), 'fa')).toEqual([
      'pa2',
      'pa3',
      'pa1',
    ])
    expect(partIds(movePart(createStart(), 'r1', 'fa', 'pa3', 0), 'fa')).toEqual([
      'pa3',
      'pa1',
      'pa2',
    ])
  })

  it('returns the very same dungeon when the position does not change, and throws outside the list', () => {
    const start = createStart()
    expect(movePart(start, 'r1', 'fa', 'pa2', 1)).toBe(start)
    expect(() => movePart(start, 'r1', 'fa', 'pa2', 3)).toThrow(RangeError)
  })
})

describe('updatePart', () => {
  it('changes the text of notes, triggers and effects', () => {
    const start = createStart()
    const note = updatePart(start, 'r1', 'fa', 'pa1', { text: 'Unlocked.' })
    const trigger = updatePart(start, 'r1', 'fb', 'pb1', { text: 'Pressure drops.' })
    const effect = updatePart(start, 'r1', 'fb', 'pb2', { text: 'Take 2d6 damage.' })
    expect(findPart(note, 'fa', 'pa1')).toMatchObject({ text: 'Unlocked.' })
    expect(findPart(trigger, 'fb', 'pb1')).toMatchObject({ text: 'Pressure drops.' })
    expect(findPart(effect, 'fb', 'pb2')).toMatchObject({ text: 'Take 2d6 damage.' })
  })

  it('changes an item name, text and value', () => {
    const result = updatePart(createStart(), 'r1', 'fa', 'pa2', {
      name: 'rope',
      text: '50 feet',
      value: 3,
    })
    expect(findPart(result, 'fa', 'pa2')).toMatchObject({ name: 'rope', text: '50 feet', value: 3 })
    expect(validateDungeon(result).ok).toBe(true)
  })

  it('adds a check to an effect and replaces the check of a check part', () => {
    const start = createStart()
    const check: Check = { ability: 'MIGHT', target: 12, tags: ['SLOW'] }
    const added = updatePart(start, 'r1', 'fb', 'pb2', { check })
    const replaced = updatePart(start, 'r1', 'fa', 'pa3', { check })
    expect(findPart(added, 'fb', 'pb2')).toMatchObject({ kind: 'effect', check })
    expect(findPart(replaced, 'fa', 'pa3')).toMatchObject({ kind: 'check', check })
    expect(validateDungeon(added).ok).toBe(true)
    expect(validateDungeon(replaced).ok).toBe(true)
  })

  it('removes optional values when they are null', () => {
    const start = createStart()
    const noCheck = updatePart(start, 'r1', 'fb', 'pb1', { check: null })
    const noValue = updatePart(start, 'r1', 'fa', 'pa2', { value: null, text: null })
    expect(findPart(noCheck, 'fb', 'pb1')).not.toHaveProperty('check')
    expect(findPart(noValue, 'fa', 'pa2')).not.toHaveProperty('value')
    expect(findPart(noValue, 'fa', 'pa2')).not.toHaveProperty('text')
    expect(validateDungeon(noCheck).ok).toBe(true)
    expect(validateDungeon(noValue).ok).toBe(true)
  })

  it('ignores values that belong to another kind', () => {
    const start = createStart()
    const check: Check = { ability: 'MIGHT', tags: [] }
    expect(updatePart(start, 'r1', 'fa', 'pa1', { name: 'x', value: 3, check })).toBe(start)
  })

  it('returns the very same dungeon when nothing would change', () => {
    const start = createStart()
    expect(updatePart(start, 'r1', 'fa', 'pa1', {})).toBe(start)
    expect(updatePart(start, 'r1', 'fa', 'pa1', { text: 'Locked.' })).toBe(start)
    expect(updatePart(start, 'r1', 'fa', 'pa2', { name: 'torch', text: 'd6', value: 1 })).toBe(
      start,
    )
  })

  it('throws when a value would make the part invalid', () => {
    const start = createStart()
    expect(() => updatePart(start, 'r1', 'fa', 'pa1', { text: null })).toThrow(RangeError)
    expect(() => updatePart(start, 'r1', 'fa', 'pa3', { check: null })).toThrow(RangeError)
    expect(() => updatePart(start, 'r1', 'fa', 'pa2', { value: -1 })).toThrow(RangeError)
    expect(() => updatePart(start, 'r1', 'fa', 'pa2', { value: 2.5 })).toThrow(RangeError)
  })

  it('throws for an unknown part, feature or room', () => {
    const start = createStart()
    expect(() => updatePart(start, 'r1', 'fa', 'ghost', { text: 'x' })).toThrow(RangeError)
    expect(() => updatePart(start, 'r1', 'ghost', 'pa1', { text: 'x' })).toThrow(RangeError)
    expect(() => updatePart(start, 'ghost', 'fa', 'pa1', { text: 'x' })).toThrow(RangeError)
  })
})
