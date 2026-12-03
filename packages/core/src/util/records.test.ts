import { describe, expect, it } from 'vitest'
import { getOwn, omitKeys } from './records'
import { deepFreeze } from '../testing/freeze'

const TABLE: Record<string, number> = { a: 1, b: 2 }

describe('getOwn', () => {
  it('returns the value for an own key and undefined for a missing one', () => {
    expect(getOwn(TABLE, 'b')).toBe(2)
    expect(getOwn(TABLE, 'missing')).toBeUndefined()
  })

  it('does not return properties inherited from Object', () => {
    expect(getOwn(TABLE, 'constructor')).toBeUndefined()
    expect(getOwn(TABLE, 'toString')).toBeUndefined()
  })
})

describe('omitKeys', () => {
  it('returns a copy without the listed keys and does not modify the original', () => {
    const table = deepFreeze({ a: 1, b: 2, c: 3 })
    expect(omitKeys(table, ['a', 'c'])).toEqual({ b: 2 })
  })

  it('returns the very same table when none of the keys is present', () => {
    expect(omitKeys(TABLE, ['missing', 'constructor'])).toBe(TABLE)
    expect(omitKeys(TABLE, [])).toBe(TABLE)
  })
})
