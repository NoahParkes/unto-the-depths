import { describe, expect, it } from 'vitest'
import { createIssue } from './issue'

describe('createIssue', () => {
  it('takes the severity from the code and keeps the message and path', () => {
    const error = createIssue('duplicate-id', 'Repeated', ['rooms', 'r1', 'id'])
    expect(error).toEqual({
      code: 'duplicate-id',
      severity: 'error',
      message: 'Repeated',
      path: ['rooms', 'r1', 'id'],
    })
    expect(createIssue('room-unreachable', 'Cut off', ['rooms', 'r2']).severity).toBe('warning')
  })
})
