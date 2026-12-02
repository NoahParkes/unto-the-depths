import { describe, expect, it } from 'vitest'
import { filterByRepeatedKey, findDuplicates } from './duplicates'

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

describe('filterByRepeatedKey', () => {
  it('keeps every item whose key is shared, in the original order', () => {
    const items = [
      { name: 'a', group: 1 },
      { name: 'b', group: 2 },
      { name: 'c', group: 1 },
      { name: 'd', group: 3 },
    ]
    expect(filterByRepeatedKey(items, (item) => item.group).map((item) => item.name)).toEqual([
      'a',
      'c',
    ])
  })

  it('returns an empty list when every key is unique', () => {
    expect(filterByRepeatedKey(['x', 'y'], (item) => item)).toEqual([])
  })
})
