import { describe, expect, it } from 'vitest'
import { settle } from './async'

describe('settle', () => {
  it('lets a chain of ready promise callbacks finish', async () => {
    let value = 0
    void Promise.resolve()
      .then(() => {
        value = 1
      })
      .then(() => {
        value = 2
      })
      .then(() => {
        value = 3
      })
    expect(value).toBe(0)
    await settle()
    expect(value).toBe(3)
  })
})
