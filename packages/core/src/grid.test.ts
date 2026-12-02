import { describe, expect, it } from 'vitest'
import {
  DIRECTIONS,
  cellKey,
  cellsEqual,
  directionBetween,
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
  it('finds the direction between adjacent cells', () => {
    for (const direction of DIRECTIONS) {
      expect(directionBetween(origin, step(origin, direction))).toBe(direction)
    }
  })

  it('returns undefined for the same cell, diagonals and distant cells', () => {
    expect(directionBetween(origin, origin)).toBeUndefined()
    expect(directionBetween(origin, { col: 1, row: 1 })).toBeUndefined()
    expect(directionBetween(origin, { col: 2, row: 0 })).toBeUndefined()
  })
})

describe('cellKey', () => {
  it('distinguishes cells, including negative coordinates', () => {
    expect(cellKey({ col: 1, row: -1 })).not.toBe(cellKey({ col: -1, row: 1 }))
    expect(cellKey({ col: 12, row: 3 })).not.toBe(cellKey({ col: 1, row: 23 }))
  })
})
