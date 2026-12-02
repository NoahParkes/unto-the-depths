import { describe, expect, it } from 'vitest'
import { getOwn } from './records'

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
