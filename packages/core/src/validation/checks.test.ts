import { describe, expect, it } from 'vitest'
import { createDungeonFixture, createPassageFixture, createRoomFixture } from '../testing/fixtures'
import { checkRoomOrder, checkTableKeys, checkUniqueIds } from './checks'
import type { ValidationIssue } from './issue'

/**
 * Extracts the codes from a list of issues, for concise assertions.
 *
 * @param issues The issues to read.
 * @returns The code of each issue, in order.
 */
function codesOf(issues: readonly ValidationIssue[]): string[] {
  return issues.map((issue) => issue.code)
}

/**
 * Extracts the paths from a list of issues, for concise assertions.
 *
 * @param issues The issues to read.
 * @returns The path of each issue, in order.
 */
function pathsOf(issues: readonly ValidationIssue[]): unknown[] {
  return issues.map((issue) => issue.path)
}

describe('checkRoomOrder', () => {
  it('reports nothing for a valid room order', () => {
    expect(checkRoomOrder(createDungeonFixture())).toEqual([])
  })

  it('reports a room listed more than once', () => {
    const dungeon = { ...createDungeonFixture(), roomOrder: ['r1', 'r1', 'r2'] }
    expect(codesOf(checkRoomOrder(dungeon))).toEqual(['room-order-duplicate'])
  })

  it('reports unknown rooms, including names inherited from Object', () => {
    const dungeon = { ...createDungeonFixture(), roomOrder: ['r1', 'r2', 'ghost', 'constructor'] }
    const issues = checkRoomOrder(dungeon)
    expect(codesOf(issues)).toEqual(['room-order-unknown-room', 'room-order-unknown-room'])
    expect(pathsOf(issues)).toEqual([
      ['roomOrder', 2],
      ['roomOrder', 3],
    ])
  })

  it('reports a room that is missing from the order', () => {
    const issues = checkRoomOrder({ ...createDungeonFixture(), roomOrder: ['r1'] })
    expect(codesOf(issues)).toEqual(['room-missing-from-order'])
    expect(pathsOf(issues)).toEqual([['rooms', 'r2']])
  })
})

describe('checkTableKeys', () => {
  it('reports nothing when every entry is stored under its own ID', () => {
    expect(checkTableKeys(createDungeonFixture())).toEqual([])
  })

  it('reports rooms and passageways stored under the wrong key', () => {
    const dungeon = {
      ...createDungeonFixture(),
      rooms: { wrong: createRoomFixture('r1', { col: 0, row: 0 }) },
      passageways: { oops: createPassageFixture('p1', 'r1', 'r2') },
    }
    const issues = checkTableKeys(dungeon)
    expect(codesOf(issues)).toEqual(['table-key-mismatch', 'table-key-mismatch'])
    expect(pathsOf(issues)).toEqual([
      ['rooms', 'wrong', 'id'],
      ['passageways', 'oops', 'id'],
    ])
  })
})

describe('checkUniqueIds', () => {
  it('reports nothing when every ID is unique', () => {
    expect(checkUniqueIds(createDungeonFixture())).toEqual([])
  })

  it('reports every occurrence of an ID shared by different kinds of entity', () => {
    const dungeon = {
      ...createDungeonFixture(),
      passageways: { r1: createPassageFixture('r1', 'r1', 'r2') },
    }
    const issues = checkUniqueIds(dungeon)
    expect(codesOf(issues)).toEqual(['duplicate-id', 'duplicate-id'])
    expect(pathsOf(issues)).toEqual([
      ['rooms', 'r1', 'id'],
      ['passageways', 'r1', 'id'],
    ])
  })

  it('reports IDs repeated between a feature and one of its parts', () => {
    const dungeon = createDungeonFixture()
    dungeon.rooms['r1'] = createRoomFixture(
      'r1',
      { col: 0, row: 0 },
      {
        features: [
          {
            id: 'dup',
            kind: 'detail',
            title: '',
            text: '',
            trapped: false,
            parts: [{ id: 'dup', kind: 'note', text: '' }],
          },
        ],
      },
    )
    const issues = checkUniqueIds(dungeon)
    expect(pathsOf(issues)).toEqual([
      ['rooms', 'r1', 'features', 0, 'id'],
      ['rooms', 'r1', 'features', 0, 'parts', 0, 'id'],
    ])
  })
})
