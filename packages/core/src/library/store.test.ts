import { describe, expect, it } from 'vitest'
import { StoreError } from './store'

describe('StoreError', () => {
  it('is an Error that carries its code, message and the current revision', () => {
    const error = new StoreError('conflict', 'Changed elsewhere.', 7)
    expect(error).toBeInstanceOf(Error)
    expect(error.name).toBe('StoreError')
    expect(error.code).toBe('conflict')
    expect(error.message).toBe('Changed elsewhere.')
    expect(error.currentRevision).toBe(7)
    expect(new StoreError('not-found', 'Missing.').currentRevision).toBeUndefined()
  })
})
