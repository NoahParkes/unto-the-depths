import { describe, expect, it } from 'vitest'
import { applyPatch, getOwn, isRecord, omitKeys } from './records'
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

describe('applyPatch', () => {
  it('applies changed values to a copy and leaves the original alone', () => {
    const target = deepFreeze({ name: 'a', size: 1, flag: true })
    const result = applyPatch(target, { name: 'b', flag: false }, ['name', 'size', 'flag'])
    expect(result).toEqual({ name: 'b', size: 1, flag: false })
    expect(result).not.toBe(target)
  })

  it('returns the very same object when nothing would change', () => {
    const target = { name: 'a', size: 1 }
    expect(applyPatch(target, {}, ['name', 'size'])).toBe(target)
    expect(applyPatch(target, { name: 'a', size: 1 }, ['name', 'size'])).toBe(target)
    expect(applyPatch(target, { name: undefined }, ['name', 'size'])).toBe(target)
  })

  it('ignores fields that are not listed, even if the patch contains them', () => {
    const target = { name: 'a', id: 'fixed' }
    const changed = { name: 'b', id: 'hacked' }
    expect(applyPatch(target, changed, ['name'])).toEqual({ name: 'b', id: 'fixed' })
    const unchanged = { name: 'a', id: 'hacked' }
    expect(applyPatch(target, unchanged, ['name'])).toBe(target)
  })

  it('removes a field when its value is null, and does nothing when the field is already absent', () => {
    interface Sample {
      name: string
      note?: string
    }
    const withNote: Sample = deepFreeze({ name: 'a', note: 'x' })
    const cleared = applyPatch(withNote, { note: null }, ['note'])
    expect(cleared).toEqual({ name: 'a' })
    expect(Object.hasOwn(cleared, 'note')).toBe(false)

    const withoutNote: Sample = { name: 'a' }
    expect(applyPatch(withoutNote, { note: null }, ['note'])).toBe(withoutNote)
  })

  it('ignores null for fields that are not listed', () => {
    const target = { name: 'a', note: 'x' }
    const untyped = { name: 'a', note: null }
    expect(applyPatch(target, untyped, ['name'])).toBe(target)
  })
})

describe('isRecord', () => {
  it('accepts objects', () => {
    expect(isRecord({})).toBe(true)
    expect(isRecord({ a: 1 })).toBe(true)
  })

  it('rejects null, arrays, functions and primitives', () => {
    for (const value of [null, undefined, [], [1], () => 1, 'text', 42, true]) {
      expect(isRecord(value)).toBe(false)
    }
  })
})
