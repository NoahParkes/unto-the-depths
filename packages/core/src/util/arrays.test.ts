import { describe, expect, it } from 'vitest'
import { deepFreeze } from '../testing/freeze'
import { swapItems } from './arrays'

describe('swapItems', () => {
  it('exchanges two items in a copy without modifying the original', () => {
    const items = deepFreeze(['a', 'b', 'c', 'd'])
    expect(swapItems(items, 0, 3)).toEqual(['d', 'b', 'c', 'a'])
    expect(swapItems(items, 3, 0)).toEqual(['d', 'b', 'c', 'a'])
  })

  it('returns an equal but separate copy when both positions are the same', () => {
    const items = ['a', 'b']
    const result = swapItems(items, 1, 1)
    expect(result).toEqual(items)
    expect(result).not.toBe(items)
  })

  it('throws for positions outside the list or that are not whole numbers', () => {
    for (const index of [-1, 3, 0.5, Number.NaN]) {
      expect(() => swapItems(['a', 'b', 'c'], 0, index)).toThrow(RangeError)
    }
  })
})
