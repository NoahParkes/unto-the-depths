import { describe, expect, it } from 'vitest'
import { deepFreeze } from '../testing/freeze'
import { insertAt, moveItem, removeAt, replaceAt, swapItems } from './arrays'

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

describe('insertAt', () => {
  it('inserts at the start, middle and end without modifying the original', () => {
    const items = deepFreeze(['a', 'b'])
    expect(insertAt(items, 0, 'x')).toEqual(['x', 'a', 'b'])
    expect(insertAt(items, 1, 'x')).toEqual(['a', 'x', 'b'])
    expect(insertAt(items, 2, 'x')).toEqual(['a', 'b', 'x'])
  })

  it('throws for positions beyond the end or that are not whole numbers', () => {
    for (const index of [-1, 3, 0.5, Number.NaN]) {
      expect(() => insertAt(['a', 'b'], index, 'x')).toThrow(RangeError)
    }
  })
})

describe('removeAt', () => {
  it('removes the item at a position without modifying the original', () => {
    const items = deepFreeze(['a', 'b', 'c'])
    expect(removeAt(items, 0)).toEqual(['b', 'c'])
    expect(removeAt(items, 2)).toEqual(['a', 'b'])
  })

  it('throws for positions outside the list', () => {
    for (const index of [-1, 3, 0.5, Number.NaN]) {
      expect(() => removeAt(['a', 'b', 'c'], index)).toThrow(RangeError)
    }
  })
})

describe('replaceAt', () => {
  it('replaces the item at a position without modifying the original', () => {
    const items = deepFreeze(['a', 'b', 'c'])
    expect(replaceAt(items, 1, 'x')).toEqual(['a', 'x', 'c'])
  })

  it('throws for positions outside the list', () => {
    for (const index of [-1, 3, 0.5, Number.NaN]) {
      expect(() => replaceAt(['a', 'b', 'c'], index, 'x')).toThrow(RangeError)
    }
  })
})

describe('moveItem', () => {
  it('moves an item forwards and backwards, shifting the items in between', () => {
    const items = deepFreeze(['a', 'b', 'c', 'd'])
    expect(moveItem(items, 0, 2)).toEqual(['b', 'c', 'a', 'd'])
    expect(moveItem(items, 3, 0)).toEqual(['d', 'a', 'b', 'c'])
  })

  it('returns an equal but separate copy when the position does not change', () => {
    const items = ['a', 'b', 'c']
    const result = moveItem(items, 1, 1)
    expect(result).toEqual(items)
    expect(result).not.toBe(items)
  })

  it('throws when either position is outside the list', () => {
    expect(() => moveItem(['a', 'b'], 0, 2)).toThrow(RangeError)
    expect(() => moveItem(['a', 'b'], -1, 0)).toThrow(RangeError)
  })
})
