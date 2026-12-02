import { describe, expect, it } from 'vitest'
import { DIRECTIONS } from '../grid'
import { CellSchema, DirectionSchema, IdSchema } from './primitives'

describe('IdSchema', () => {
  it('accepts non-empty strings and rejects empty or non-string values', () => {
    expect(IdSchema.safeParse('room-1').success).toBe(true)
    expect(IdSchema.safeParse('').success).toBe(false)
    expect(IdSchema.safeParse(42).success).toBe(false)
  })
})

describe('DirectionSchema', () => {
  it('accepts every direction and nothing else', () => {
    for (const direction of DIRECTIONS) {
      expect(DirectionSchema.safeParse(direction).success).toBe(true)
    }
    expect(DirectionSchema.safeParse('X').success).toBe(false)
    expect(DirectionSchema.safeParse('n').success).toBe(false)
  })
})

describe('CellSchema', () => {
  it('accepts integer coordinates, including negatives', () => {
    expect(CellSchema.safeParse({ col: 0, row: 0 }).success).toBe(true)
    expect(CellSchema.safeParse({ col: -3, row: 7 }).success).toBe(true)
  })

  it('rejects fractions, strings, missing fields and unknown fields', () => {
    expect(CellSchema.safeParse({ col: 1.5, row: 0 }).success).toBe(false)
    expect(CellSchema.safeParse({ col: '1', row: 0 }).success).toBe(false)
    expect(CellSchema.safeParse({ col: 1 }).success).toBe(false)
    expect(CellSchema.safeParse({ col: 1, row: 0, extra: true }).success).toBe(false)
  })
})
