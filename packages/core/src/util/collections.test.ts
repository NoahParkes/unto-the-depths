import { describe, expect, it } from 'vitest'
import { deepFreeze } from '../testing/freeze'
import { addItem, moveById, removeById, requireIndexById, updateById } from './collections'

interface Item {
  readonly id: string
  readonly label: string
}

/**
 * Creates a frozen list of three items, so any attempt to modify it throws.
 *
 * @returns Items `a`, `b` and `c`.
 */
function createItems(): Item[] {
  return deepFreeze([
    { id: 'a', label: 'A' },
    { id: 'b', label: 'B' },
    { id: 'c', label: 'C' },
  ])
}

/**
 * Lists the IDs of items, for concise assertions.
 *
 * @param items The items to read.
 * @returns Their IDs in order.
 */
function idsOf(items: readonly Item[]): string[] {
  return items.map((item) => item.id)
}

describe('requireIndexById', () => {
  it('finds the position of an item by ID', () => {
    expect(requireIndexById(createItems(), 'b', 'item')).toBe(1)
  })

  it('throws a RangeError that names the kind of thing that is missing', () => {
    expect(() => requireIndexById(createItems(), 'z', 'widget')).toThrow(RangeError)
    expect(() => requireIndexById(createItems(), 'z', 'widget')).toThrow("Unknown widget 'z'")
  })
})

describe('addItem', () => {
  it('appends by default, inserts at a position and rejects a position beyond the end', () => {
    const items = createItems()
    const extra = { id: 'd', label: 'D' }
    expect(idsOf(addItem(items, extra))).toEqual(['a', 'b', 'c', 'd'])
    expect(idsOf(addItem(items, extra, 1))).toEqual(['a', 'd', 'b', 'c'])
    expect(() => addItem(items, extra, 4)).toThrow(RangeError)
  })
})

describe('removeById', () => {
  it('removes the item with the given ID and shares the others', () => {
    const items = createItems()
    const result = removeById(items, 'b', 'item')
    expect(idsOf(result)).toEqual(['a', 'c'])
    expect(result[0]).toBe(items[0])
  })
})

describe('moveById', () => {
  it('moves an item forwards and backwards', () => {
    const items = createItems()
    expect(idsOf(moveById(items, 'a', 2, 'item'))).toEqual(['b', 'c', 'a'])
    expect(idsOf(moveById(items, 'c', 0, 'item'))).toEqual(['c', 'a', 'b'])
  })

  it('returns the very same list when the position does not change, and rejects positions outside it', () => {
    const items = createItems()
    expect(moveById(items, 'b', 1, 'item')).toBe(items)
    expect(() => moveById(items, 'b', 3, 'item')).toThrow(RangeError)
  })
})

describe('updateById', () => {
  it('replaces one item and shares the rest', () => {
    const items = createItems()
    const result = updateById(items, 'b', (item) => ({ ...item, label: 'Changed' }), 'item')
    expect(result[1]?.label).toBe('Changed')
    expect(result[0]).toBe(items[0])
    expect(result[2]).toBe(items[2])
  })

  it('returns the very same list when the update returns the item it was given', () => {
    const items = createItems()
    expect(updateById(items, 'b', (item) => item, 'item')).toBe(items)
  })
})
