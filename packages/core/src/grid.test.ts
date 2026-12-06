import { describe, expect, it } from 'vitest'
import {
  DIRECTIONS,
  cellsBetween,
  cellsEqual,
  directionBetween,
  lineBetween,
  opposite,
  step,
  translate,
} from './grid'

/**
 * A cell on the dungeon grid, identified by its column and row.
 */
const origin = { col: 0, row: 0 }

describe('translate', () => {
  it('adds an offset to a cell without changing the original', () => {
    const cell = { col: 2, row: -3 }
    expect(translate(cell, { col: -5, row: 4 })).toEqual({ col: -3, row: 1 })
    expect(cell).toEqual({ col: 2, row: -3 })
  })
})

describe('step', () => {
  it('moves one cell, with rows increasing southwards', () => {
    expect(step(origin, 'N')).toEqual({ col: 0, row: -1 })
    expect(step(origin, 'E')).toEqual({ col: 1, row: 0 })
    expect(step(origin, 'S')).toEqual({ col: 0, row: 1 })
    expect(step(origin, 'W')).toEqual({ col: -1, row: 0 })
  })

  it('returns to the start after stepping and then stepping back', () => {
    for (const direction of DIRECTIONS) {
      expect(step(step(origin, direction), opposite(direction))).toEqual(origin)
    }
  })
})

describe('opposite', () => {
  it('is its own inverse and never maps a direction to itself', () => {
    for (const direction of DIRECTIONS) {
      expect(opposite(opposite(direction))).toBe(direction)
      expect(opposite(direction)).not.toBe(direction)
    }
  })
})

describe('cellsEqual', () => {
  it('compares positions, not object identity', () => {
    expect(cellsEqual({ col: 1, row: 2 }, { col: 1, row: 2 })).toBe(true)
    expect(cellsEqual({ col: 1, row: 2 }, { col: 2, row: 1 })).toBe(false)
  })
})

describe('directionBetween', () => {
  it('finds the direction to a cell on a line, at any distance', () => {
    for (const direction of DIRECTIONS) {
      const near = step(origin, direction)
      const far = step(step(near, direction), direction)
      expect(directionBetween(origin, near)).toBe(direction)
      expect(directionBetween(origin, far)).toBe(direction)
    }
  })

  it('returns undefined for the same cell and for cells that are not on a line', () => {
    expect(directionBetween(origin, origin)).toBeUndefined()
    expect(directionBetween(origin, { col: 1, row: 2 })).toBeUndefined()
    expect(directionBetween(origin, { col: 2, row: -1 })).toBeUndefined()
  })
})

describe('lineBetween', () => {
  it('reports the direction and the number of steps', () => {
    expect(lineBetween(origin, { col: 3, row: 0 })).toEqual({ direction: 'E', distance: 3 })
    expect(lineBetween({ col: 2, row: 5 }, { col: 2, row: 1 })).toEqual({
      direction: 'N',
      distance: 4,
    })
    expect(lineBetween({ col: -1, row: 0 }, { col: -2, row: 0 })).toEqual({
      direction: 'W',
      distance: 1,
    })
  })

  it('returns undefined when the cells are the same or not on a line', () => {
    expect(lineBetween(origin, origin)).toBeUndefined()
    expect(lineBetween(origin, { col: 1, row: 2 })).toBeUndefined()
  })
})

describe('cellsBetween', () => {
  it('lists the cells strictly between two cells on a line, in order from the first', () => {
    expect(cellsBetween(origin, { col: 3, row: 0 })).toEqual([
      { col: 1, row: 0 },
      { col: 2, row: 0 },
    ])
    expect(cellsBetween({ col: 0, row: 4 }, { col: 0, row: 1 })).toEqual([
      { col: 0, row: 3 },
      { col: 0, row: 2 },
    ])
  })

  it('returns an empty list for neighbouring cells and for cells not on a line', () => {
    expect(cellsBetween(origin, { col: 1, row: 0 })).toEqual([])
    expect(cellsBetween(origin, { col: 1, row: 2 })).toEqual([])
  })
})
