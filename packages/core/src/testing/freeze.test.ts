import { describe, expect, it } from 'vitest'
import { deepFreeze } from './freeze'

describe('deepFreeze', () => {
  it('returns the same object, frozen at every depth', () => {
    const original = { list: [1, 2], nested: { n: 1 } }
    const frozen = deepFreeze(original)
    expect(frozen).toBe(original)
    expect(Object.isFrozen(frozen.list)).toBe(true)
    expect(Object.isFrozen(frozen.nested)).toBe(true)
  })

  it('makes any modification throw', () => {
    const frozen = deepFreeze({ list: [1, 2], nested: { n: 1 } })
    expect(() => frozen.list.push(3)).toThrow(TypeError)
    expect(() => {
      frozen.nested.n = 2
    }).toThrow(TypeError)
  })

  it('leaves primitives alone', () => {
    expect(deepFreeze(5)).toBe(5)
    expect(deepFreeze(null)).toBeNull()
  })
})
