import { describe, expect, it } from 'vitest'
import { createSequentialIdGenerator } from '../ids'
import { buildDungeonViews, formatRoomHeading, isSignEntry } from '../projections/roomView'
import type { Dungeon } from '../schema/dungeon'
import { createEchoingCisternFixture } from '../testing/echoingCistern'
import { createPassageFixture, createRowDungeonFixture } from '../testing/fixtures'
import { deepFreeze } from '../testing/freeze'
import { validateDungeon } from '../validation/validate'
import { cloneWithNewIds } from './cloneDungeon'

/**
 * Describes everything a reader sees in a dungeon, without any IDs, so two dungeons can be compared.
 *
 * @param dungeon The dungeon to describe.
 * @returns One line per room heading, entry and sign.
 */
function describeReading(dungeon: Dungeon): unknown[] {
  return buildDungeonViews(dungeon, { hideBlankSigns: true }).map((view) => [
    formatRoomHeading(view),
    view.description,
    ...view.entries.map((entry) =>
      isSignEntry(entry)
        ? [entry.letter, entry.direction, entry.sign.text, entry.leadsTo]
        : [entry.letter, entry.label, entry.feature.title, entry.feature.text],
    ),
  ])
}

/**
 * Collects the value of every property called `id`, at any depth.
 *
 * @param value The value to search.
 * @returns Every `id` found.
 */
function collectIds(value: unknown): string[] {
  if (Array.isArray(value)) return value.flatMap(collectIds)
  if (typeof value !== 'object' || value === null) return []
  return Object.entries(value).flatMap(([key, child]) =>
    key === 'id' && typeof child === 'string' ? [child] : collectIds(child),
  )
}

describe('cloneWithNewIds', () => {
  it('gives a valid copy that reads exactly like the original', () => {
    const original = deepFreeze(createEchoingCisternFixture())
    const copy = cloneWithNewIds(original, createSequentialIdGenerator('copy'))

    expect(validateDungeon(copy)).toEqual({ ok: true, dungeon: copy, warnings: [] })
    expect(describeReading(copy)).toEqual(describeReading(original))
    expect(copy.title).toBe(original.title)
    expect(copy.hostilityTier).toBe(original.hostilityTier)
  })

  it('gives every entity a new, unique ID, taken in the documented order', () => {
    const original = createEchoingCisternFixture()
    const copy = cloneWithNewIds(original, createSequentialIdGenerator('copy'))

    expect(copy.id).toBe('copy-1')
    expect(copy.roomOrder).toEqual(Array.from({ length: 12 }, (_, index) => `copy-${index + 2}`))

    const originalIds = new Set(collectIds(original))
    const copyIds = collectIds(copy)
    expect(new Set(copyIds).size).toBe(copyIds.length)
    expect(copyIds.some((id) => originalIds.has(id))).toBe(false)
    expect(copyIds).toHaveLength(originalIds.size)
  })

  it('is deterministic for a given generator', () => {
    const original = createEchoingCisternFixture()
    expect(cloneWithNewIds(original, createSequentialIdGenerator('x'))).toEqual(
      cloneWithNewIds(original, createSequentialIdGenerator('x')),
    )
  })

  it('does not modify the original and shares the values it does not change', () => {
    const original = deepFreeze(createEchoingCisternFixture())
    const copy = cloneWithNewIds(original, createSequentialIdGenerator('copy'))
    const firstRoom = copy.rooms[copy.roomOrder[0] ?? '']
    expect(firstRoom?.cell).toBe(original.rooms['r1']?.cell)
    expect(copy.overview.premise).toBe(original.overview.premise)
  })

  it('copies a dungeon with a single room and no passageways', () => {
    const original = deepFreeze(createRowDungeonFixture(1))
    const copy = cloneWithNewIds(original, createSequentialIdGenerator('c'))
    expect(copy.roomOrder).toEqual(['c-2'])
    expect(Object.keys(copy.passageways)).toEqual([])
    expect(validateDungeon(copy).ok).toBe(true)
  })

  it('throws for a dungeon whose passageway leads to a room that does not exist', () => {
    const broken: Dungeon = {
      ...createRowDungeonFixture(2),
      passageways: { p1: createPassageFixture('p1', 'r1', 'ghost') },
    }
    expect(() => cloneWithNewIds(broken, createSequentialIdGenerator('c'))).toThrow(RangeError)
  })
})
