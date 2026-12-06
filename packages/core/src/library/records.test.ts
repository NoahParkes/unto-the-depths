import { describe, expect, it } from 'vitest'
import { createRowDungeonFixture } from '../testing/fixtures'
import { deepFreeze } from '../testing/freeze'
import { summariseRecord, sortSummaries, type DungeonRecord, type DungeonSummary } from './records'

/**
 * Builds a summary with the given identity and time. Other fields are fixed.
 *
 * @param id The summary's ID.
 * @param updatedAt When it was last updated.
 * @returns A summary fixture.
 */
function summary(id: string, updatedAt: number): DungeonSummary {
  return {
    id,
    title: id,
    hostilityTier: 0,
    roomCount: 1,
    revision: 1,
    createdAt: 0,
    updatedAt,
    trashedAt: undefined,
  }
}

describe('summariseRecord', () => {
  it('copies what a list shows, with the record bookkeeping', () => {
    const record: DungeonRecord = {
      dungeon: { ...createRowDungeonFixture(3), id: 'a', title: 'Echo' },
      revision: 4,
      createdAt: 10,
      updatedAt: 20,
      trashedAt: 30,
    }
    expect(summariseRecord(record)).toEqual({
      id: 'a',
      title: 'Echo',
      hostilityTier: 0,
      roomCount: 3,
      revision: 4,
      createdAt: 10,
      updatedAt: 20,
      trashedAt: 30,
    })
  })
})

describe('sortSummaries', () => {
  it('puts the most recently updated first and orders equal times by ID', () => {
    const sorted = sortSummaries([summary('b', 5), summary('c', 9), summary('a', 5)])
    expect(sorted.map((entry) => entry.id)).toEqual(['c', 'a', 'b'])
  })

  it('returns a new list and does not modify its input', () => {
    const input = deepFreeze([summary('a', 1), summary('b', 2)])
    expect(sortSummaries(input)).not.toBe(input)
  })
})
