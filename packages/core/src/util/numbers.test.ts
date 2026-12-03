import { describe, expect, it } from 'vitest'
import { clamp } from './numbers'

describe('clamp', () => {
  it('returns the value when it is within range and the nearest bound when it is not', () => {
    expect(clamp(5, 1, 10)).toBe(5)
    expect(clamp(0, 1, 10)).toBe(1)
    expect(clamp(99, 1, 10)).toBe(10)
    expect(clamp(Number.POSITIVE_INFINITY, 1, 10)).toBe(10)
  })

  it('accepts bounds that are equal and passes NaN through', () => {
    expect(clamp(7, 3, 3)).toBe(3)
    expect(clamp(Number.NaN, 1, 10)).toBeNaN()
  })
})
