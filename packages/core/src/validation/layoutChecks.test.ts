import { describe, expect, it } from 'vitest'
import {
  createDungeonFixture,
  createPassageFixture,
  createRoomFixture,
  createRowDungeonFixture,
} from '../testing/fixtures'
import { codesOf, pathsOf } from '../testing/issues'
import {
  checkPassageAlignment,
  checkPassageBlocked,
  checkPassageDuplicates,
  checkPassageRooms,
  checkReachability,
  checkRoomOverlap,
} from './layoutChecks'

describe('checkPassageRooms', () => {
  it('reports nothing when every passageway end attaches to a room', () => {
    expect(checkPassageRooms(createDungeonFixture())).toEqual([])
  })

  it('reports an end attached to a room that does not exist', () => {
    const dungeon = createDungeonFixture()
    dungeon.passageways['p1'] = createPassageFixture('p1', 'r1', 'ghost')
    const issues = checkPassageRooms(dungeon)
    expect(codesOf(issues)).toEqual(['passage-unknown-room'])
    expect(pathsOf(issues)).toEqual([['passageways', 'p1', 'ends', 1, 'roomId']])
  })
})

describe('checkPassageAlignment', () => {
  it('reports nothing for rooms on a straight line, whether neighbours or further apart', () => {
    expect(checkPassageAlignment(createDungeonFixture())).toEqual([])
    const dungeon = createDungeonFixture()
    dungeon.rooms['r2'] = createRoomFixture('r2', { col: 0, row: -3 })
    expect(checkPassageAlignment(dungeon)).toEqual([])
    dungeon.rooms['r2'] = createRoomFixture('r2', { col: 4, row: 0 })
    expect(checkPassageAlignment(dungeon)).toEqual([])
  })

  it('reports rooms that are diagonal or otherwise not on a line', () => {
    for (const cell of [
      { col: 1, row: -1 },
      { col: 1, row: -2 },
    ]) {
      const dungeon = createDungeonFixture()
      dungeon.rooms['r2'] = createRoomFixture('r2', cell)
      const issues = checkPassageAlignment(dungeon)
      expect(codesOf(issues)).toEqual(['passage-not-aligned'])
      expect(pathsOf(issues)).toEqual([['passageways', 'p1']])
    }
  })

  it('leaves passageways attached to missing rooms to the missing-room check', () => {
    const dungeon = createDungeonFixture()
    dungeon.passageways['p1'] = createPassageFixture('p1', 'r1', 'ghost')
    expect(checkPassageAlignment(dungeon)).toEqual([])
  })
})

describe('checkPassageBlocked', () => {
  it('reports nothing for neighbours, and for a long passageway across empty cells', () => {
    expect(checkPassageBlocked(createDungeonFixture())).toEqual([])
    const dungeon = createDungeonFixture()
    dungeon.rooms['r2'] = createRoomFixture('r2', { col: 0, row: -3 })
    expect(checkPassageBlocked(dungeon)).toEqual([])
  })

  it('reports a passageway that would skip a room lying between its two rooms', () => {
    const dungeon = createRowDungeonFixture(3)
    dungeon.passageways['p3'] = createPassageFixture('p3', 'r1', 'r3')
    const issues = checkPassageBlocked(dungeon)
    expect(codesOf(issues)).toEqual(['passage-blocked'])
    expect(pathsOf(issues)).toEqual([['passageways', 'p3']])
    expect(issues[0]?.message).toContain("'r2'")
  })

  it('ignores passageways attached to missing rooms and rooms that are not on a line', () => {
    const missing = createDungeonFixture()
    missing.passageways['p1'] = createPassageFixture('p1', 'r1', 'ghost')
    expect(checkPassageBlocked(missing)).toEqual([])

    const crooked = createDungeonFixture()
    crooked.rooms['r2'] = createRoomFixture('r2', { col: 1, row: -2 })
    expect(checkPassageBlocked(crooked)).toEqual([])
  })
})

describe('checkPassageDuplicates', () => {
  it('reports nothing when each pair of rooms is joined once', () => {
    expect(checkPassageDuplicates(createDungeonFixture())).toEqual([])
  })

  it('reports passageways that join the same rooms, whichever way round', () => {
    const dungeon = createDungeonFixture()
    dungeon.passageways['p2'] = createPassageFixture('p2', 'r2', 'r1')
    const issues = checkPassageDuplicates(dungeon)
    expect(codesOf(issues)).toEqual(['passage-duplicate', 'passage-duplicate'])
    expect(pathsOf(issues)).toEqual([
      ['passageways', 'p1'],
      ['passageways', 'p2'],
    ])
  })
})

describe('checkRoomOverlap', () => {
  it('reports nothing when every room has its own cell', () => {
    expect(checkRoomOverlap(createDungeonFixture())).toEqual([])
  })

  it('reports every room that shares a cell', () => {
    const dungeon = createDungeonFixture()
    dungeon.rooms['r2'] = createRoomFixture('r2', { col: 0, row: 0 })
    const issues = checkRoomOverlap(dungeon)
    expect(codesOf(issues)).toEqual(['room-overlap', 'room-overlap'])
    expect(pathsOf(issues)).toEqual([
      ['rooms', 'r1', 'cell'],
      ['rooms', 'r2', 'cell'],
    ])
  })
})

describe('checkReachability', () => {
  it('reports nothing when every room can be reached from the entrance', () => {
    expect(checkReachability(createDungeonFixture())).toEqual([])
  })

  it('warns about a room with no route from the entrance', () => {
    const dungeon = createDungeonFixture()
    dungeon.roomOrder.push('r3')
    dungeon.rooms['r3'] = createRoomFixture('r3', { col: 5, row: 5 })
    const issues = checkReachability(dungeon)
    expect(codesOf(issues)).toEqual(['room-unreachable'])
    expect(issues[0]?.severity).toBe('warning')
    expect(pathsOf(issues)).toEqual([['rooms', 'r3']])
  })

  it('counts rooms that are reached through other rooms', () => {
    const dungeon = createDungeonFixture()
    dungeon.roomOrder.push('r3')
    dungeon.rooms['r3'] = createRoomFixture('r3', { col: 0, row: -2 })
    dungeon.passageways['p2'] = createPassageFixture('p2', 'r2', 'r3')
    expect(checkReachability(dungeon)).toEqual([])
  })

  it('skips the check when the entrance does not exist', () => {
    const dungeon = { ...createDungeonFixture(), roomOrder: ['ghost'] }
    expect(checkReachability(dungeon)).toEqual([])
  })
})
