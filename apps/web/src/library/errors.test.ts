import { StoreError } from '@utd/core'
import { describe, expect, it } from 'vitest'
import { GENERIC_ERROR, describeError } from './errors.ts'

describe('describeError', () => {
  it('uses the message of an error, including a store error', () => {
    expect(describeError(new Error('disk on fire'))).toBe('disk on fire')
    expect(describeError(new StoreError('not-found', 'There is no dungeon.'))).toBe(
      'There is no dungeon.',
    )
  })

  it('uses a general sentence for an error with no message, and for anything that is not an error', () => {
    expect(describeError(new Error(''))).toBe(GENERIC_ERROR)
    expect(describeError(new Error('   '))).toBe(GENERIC_ERROR)
    expect(describeError('oops')).toBe(GENERIC_ERROR)
    expect(describeError(undefined)).toBe(GENERIC_ERROR)
  })
})
