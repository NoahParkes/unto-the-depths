import { describe, expect, it } from 'vitest'
import { findDuplicates } from './duplicates'

describe('findDuplicates', () => {
  it('returns each repeated value once, in the order the repeat is first seen', () => {
    expect(findDuplicates(['a', 'b', 'a', 'c', 'b', 'a'])).toEqual(['a', 'b'])
  })

  it('returns an empty list when every value is unique, or the list is empty', () => {
    expect(findDuplicates([1, 2, 3])).toEqual([])
    expect(findDuplicates([])).toEqual([])
  })

  it('does not modify its input', () => {
    const items = ['x', 'x']
    findDuplicates(items)
    expect(items).toEqual(['x', 'x'])
  })
})
