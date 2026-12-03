import { describe, expect, it } from 'vitest'
import type { Dungeon } from '../schema/dungeon'
import { FEATURE_KINDS, type CreatureRef } from '../schema/feature'
import { createTestContext } from '../testing/context'
import { createFeatureDungeonFixture } from '../testing/fixtures'
import { deepFreeze } from '../testing/freeze'
import { validateDungeon } from '../validation/validate'
import { addFeature, moveFeature, removeFeature, updateFeature } from './features'

/**
 * Creates a frozen dungeon whose first room holds a detail `fa`, a room trap `fb` and an encounter
 * `fc`. Freezing means any attempt by a command to modify it throws.
 *
 * @returns The dungeon.
 */
function createStart(): Dungeon {
  return deepFreeze(createFeatureDungeonFixture())
}

/**
 * Lists the feature IDs of the first room, for concise assertions.
 *
 * @param dungeon The dungeon to read.
 * @returns The IDs in stored order.
 */
function featureIds(dungeon: Dungeon): string[] {
  return dungeon.rooms['r1']?.features.map((feature) => feature.id) ?? []
}

describe('addFeature', () => {
  it('appends a blank feature of every kind and returns its ID', () => {
    const start = createStart()
    for (const kind of FEATURE_KINDS) {
      const { dungeon, featureId } = addFeature(createTestContext(), start, 'r1', kind)
      expect(featureId).toBe('id-1')
      expect(featureIds(dungeon)).toEqual(['fa', 'fb', 'fc', 'id-1'])
      expect(dungeon.rooms['r1']?.features.at(-1)).toMatchObject({ id: 'id-1', kind })
      expect(dungeon.rooms['r2']).toBe(start.rooms['r2'])
      expect(validateDungeon(dungeon).ok).toBe(true)
    }
  })

  it('inserts at the given position', () => {
    const { dungeon } = addFeature(createTestContext(), createStart(), 'r1', 'detail', 1)
    expect(featureIds(dungeon)).toEqual(['fa', 'id-1', 'fb', 'fc'])
  })

  it('throws for an unknown room or a position outside the list', () => {
    const start = createStart()
    expect(() => addFeature(createTestContext(), start, 'ghost', 'detail')).toThrow(RangeError)
    expect(() => addFeature(createTestContext(), start, 'r1', 'detail', 4)).toThrow(RangeError)
  })
})

describe('removeFeature', () => {
  it('removes only that feature and shares the others', () => {
    const start = createStart()
    const result = removeFeature(start, 'r1', 'fb')
    expect(featureIds(result)).toEqual(['fa', 'fc'])
    expect(result.rooms['r1']?.features[0]).toBe(start.rooms['r1']?.features[0])
    expect(result.rooms['r2']).toBe(start.rooms['r2'])
    expect(validateDungeon(result).ok).toBe(true)
  })

  it('throws for an unknown feature or room', () => {
    const start = createStart()
    expect(() => removeFeature(start, 'r1', 'ghost')).toThrow(RangeError)
    expect(() => removeFeature(start, 'ghost', 'fa')).toThrow(RangeError)
  })
})

describe('moveFeature', () => {
  it('moves a feature to a new position', () => {
    expect(featureIds(moveFeature(createStart(), 'r1', 'fa', 2))).toEqual(['fb', 'fc', 'fa'])
    expect(featureIds(moveFeature(createStart(), 'r1', 'fc', 0))).toEqual(['fc', 'fa', 'fb'])
  })

  it('returns the very same dungeon when the position does not change, and throws outside the list', () => {
    const start = createStart()
    expect(moveFeature(start, 'r1', 'fb', 1)).toBe(start)
    expect(() => moveFeature(start, 'r1', 'fb', 3)).toThrow(RangeError)
  })
})

describe('updateFeature', () => {
  it('changes the title and text of every kind of feature', () => {
    const start = createStart()
    for (const id of ['fa', 'fb', 'fc']) {
      const result = updateFeature(start, 'r1', id, { title: 'New title', text: 'New text' })
      const feature = result.rooms['r1']?.features.find((candidate) => candidate.id === id)
      expect(feature).toMatchObject({ title: 'New title', text: 'New text' })
      expect(validateDungeon(result).ok).toBe(true)
    }
  })

  it('changes the values that belong to each kind', () => {
    const start = createStart()
    const creatures: CreatureRef[] = [{ name: 'Rat Swarm' }, { name: 'Siren', count: 1 }]

    const trap = updateFeature(start, 'r1', 'fb', { hidden: 3 })
    const detail = updateFeature(start, 'r1', 'fa', { trapped: true })
    const encounter = updateFeature(start, 'r1', 'fc', { creatures })

    expect(trap.rooms['r1']?.features[1]).toMatchObject({ kind: 'roomTrap', hidden: 3 })
    expect(detail.rooms['r1']?.features[0]).toMatchObject({ kind: 'detail', trapped: true })
    expect(encounter.rooms['r1']?.features[2]).toMatchObject({ kind: 'encounter', creatures })
    for (const result of [trap, detail, encounter]) {
      expect(validateDungeon(result).ok).toBe(true)
    }
  })

  it('ignores values that belong to another kind', () => {
    const start = createStart()
    expect(updateFeature(start, 'r1', 'fa', { hidden: 5, creatures: [{ name: 'Rat' }] })).toBe(
      start,
    )
    expect(updateFeature(start, 'r1', 'fc', { hidden: 5, trapped: true })).toBe(start)
  })

  it('returns the very same dungeon when nothing would change', () => {
    const start = createStart()
    expect(updateFeature(start, 'r1', 'fa', {})).toBe(start)
    expect(updateFeature(start, 'r1', 'fa', { title: 'Chest', text: 'A chest.' })).toBe(start)
  })

  it('throws when a value would make the feature invalid', () => {
    const start = createStart()
    expect(() => updateFeature(start, 'r1', 'fb', { hidden: 0 })).toThrow(RangeError)
    expect(() => updateFeature(start, 'r1', 'fb', { hidden: 1.5 })).toThrow(RangeError)
    expect(() => updateFeature(start, 'r1', 'fc', { creatures: [{ name: '' }] })).toThrow(
      RangeError,
    )
  })

  it('throws for an unknown feature or room', () => {
    const start = createStart()
    expect(() => updateFeature(start, 'r1', 'ghost', { title: 'x' })).toThrow(RangeError)
    expect(() => updateFeature(start, 'ghost', 'fa', { title: 'x' })).toThrow(RangeError)
  })
})
