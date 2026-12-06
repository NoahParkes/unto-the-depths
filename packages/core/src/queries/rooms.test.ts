import { describe, expect, it } from 'vitest'
import {
  createDungeonFixture,
  createRoomFixture,
  createRowDungeonFixture,
} from '../testing/fixtures'
import {
  findPassageBetween,
  findPassageCrossingCell,
  findPassagesOfRoom,
  findRoomAtCell,
  findRoomBetween,
  getEntranceId,
  getRoomIdAtNumber,
  getRoomNumber,
  indexRoomsByCell,
  requirePassageway,
  requireRoom,
} from './rooms'
import { cellKey } from '..'

describe('getEntranceId', () => {
  it('returns the first room in the room order', () => {
    expect(getEntranceId(createDungeonFixture())).toBe('r1')
  })

  it('throws when the dungeon has no rooms', () => {
    expect(() => getEntranceId({ ...createDungeonFixture(), roomOrder: [] })).toThrow(RangeError)
  })
})

describe('requireRoom', () => {
  it('returns the room with the given ID', () => {
    const dungeon = createDungeonFixture()
    expect(requireRoom(dungeon, 'r2')).toBe(dungeon.rooms['r2'])
  })

  it('throws for an unknown ID, including names inherited from Object', () => {
    expect(() => requireRoom(createDungeonFixture(), 'ghost')).toThrow(RangeError)
    expect(() => requireRoom(createDungeonFixture(), 'constructor')).toThrow(RangeError)
  })
})

describe('findRoomAtCell', () => {
  it('finds the room in a cell and returns undefined for an empty cell', () => {
    const dungeon = createDungeonFixture()
    expect(findRoomAtCell(dungeon, { col: 0, row: -1 })?.id).toBe('r2')
    expect(findRoomAtCell(dungeon, { col: 5, row: 5 })).toBeUndefined()
  })
})

describe('findPassageBetween', () => {
  it('finds the passageway whichever way round the rooms are given, and undefined otherwise', () => {
    const dungeon = createDungeonFixture()
    expect(findPassageBetween(dungeon, 'r1', 'r2')?.id).toBe('p1')
    expect(findPassageBetween(dungeon, 'r2', 'r1')?.id).toBe('p1')
    expect(findPassageBetween(dungeon, 'r1', 'ghost')).toBeUndefined()
  })
})

describe('getRoomNumber', () => {
  it('counts from 1 in room order', () => {
    const dungeon = createDungeonFixture()
    expect(getRoomNumber(dungeon, 'r1')).toBe(1)
    expect(getRoomNumber(dungeon, 'r2')).toBe(2)
  })

  it('throws for a room that is not in the order, including names inherited from Object', () => {
    expect(() => getRoomNumber(createDungeonFixture(), 'ghost')).toThrow(RangeError)
    expect(() => getRoomNumber(createDungeonFixture(), 'constructor')).toThrow(RangeError)
  })
})

describe('getRoomIdAtNumber', () => {
  it('returns the room with the given number', () => {
    const dungeon = createDungeonFixture()
    expect(getRoomIdAtNumber(dungeon, 1)).toBe('r1')
    expect(getRoomIdAtNumber(dungeon, 2)).toBe('r2')
  })

  it('throws for numbers that are out of range or not whole', () => {
    for (const roomNumber of [0, 3, -1, 1.5, Number.NaN]) {
      expect(() => getRoomIdAtNumber(createDungeonFixture(), roomNumber)).toThrow(RangeError)
    }
  })
})

describe('requirePassageway', () => {
  it('returns the passageway with the given ID', () => {
    const dungeon = createDungeonFixture()
    expect(requirePassageway(dungeon, 'p1')).toBe(dungeon.passageways['p1'])
  })

  it('throws for an unknown ID, including names inherited from Object', () => {
    expect(() => requirePassageway(createDungeonFixture(), 'ghost')).toThrow(RangeError)
    expect(() => requirePassageway(createDungeonFixture(), 'constructor')).toThrow(RangeError)
  })
})

describe('findPassagesOfRoom', () => {
  it('returns every passageway attached to the room, in table order', () => {
    const dungeon = createRowDungeonFixture(3)
    expect(findPassagesOfRoom(dungeon, 'r2').map((passage) => passage.id)).toEqual(['p1', 'p2'])
    expect(findPassagesOfRoom(dungeon, 'r1').map((passage) => passage.id)).toEqual(['p1'])
  })

  it('returns an empty list for a room with no passageways and for an unknown room', () => {
    expect(findPassagesOfRoom(createRowDungeonFixture(1), 'r1')).toEqual([])
    expect(findPassagesOfRoom(createDungeonFixture(), 'ghost')).toEqual([])
  })
})

describe('indexRoomsByCell', () => {
  it('maps the key of each room cell to that room', () => {
    const dungeon = createDungeonFixture()
    const index = indexRoomsByCell(dungeon)
    expect(index.size).toBe(2)
    expect(index.get(cellKey({ col: 0, row: -1 }))).toBe(dungeon.rooms['r2'])
    expect(index.get(cellKey({ col: 5, row: 5 }))).toBeUndefined()
  })
})

describe('findRoomBetween', () => {
  it('finds the nearest room strictly between two cells on a line', () => {
    const index = indexRoomsByCell(createRowDungeonFixture(4))
    expect(findRoomBetween(index, { col: 0, row: 0 }, { col: 3, row: 0 })?.id).toBe('r2')
    expect(findRoomBetween(index, { col: 3, row: 0 }, { col: 0, row: 0 })?.id).toBe('r3')
  })

  it('returns undefined for neighbours, an empty line and cells not on a line', () => {
    const index = indexRoomsByCell(createRowDungeonFixture(4))
    expect(findRoomBetween(index, { col: 0, row: 0 }, { col: 1, row: 0 })).toBeUndefined()
    expect(findRoomBetween(index, { col: 0, row: 1 }, { col: 3, row: 1 })).toBeUndefined()
    expect(findRoomBetween(index, { col: 0, row: 0 }, { col: 1, row: 2 })).toBeUndefined()
  })
})

describe('findPassageCrossingCell', () => {
  it('finds a passageway that runs through an empty cell between its rooms', () => {
    const dungeon = createDungeonFixture()
    dungeon.rooms['r2'] = createRoomFixture('r2', { col: 0, row: -3 })
    expect(findPassageCrossingCell(dungeon, { col: 0, row: -1 })?.id).toBe('p1')
    expect(findPassageCrossingCell(dungeon, { col: 0, row: -2 })?.id).toBe('p1')
  })

  it('does not count the cells of the rooms at its ends, or cells off its line', () => {
    const dungeon = createDungeonFixture()
    dungeon.rooms['r2'] = createRoomFixture('r2', { col: 0, row: -3 })
    expect(findPassageCrossingCell(dungeon, { col: 0, row: 0 })).toBeUndefined()
    expect(findPassageCrossingCell(dungeon, { col: 0, row: -3 })).toBeUndefined()
    expect(findPassageCrossingCell(dungeon, { col: 1, row: -1 })).toBeUndefined()
  })
})
