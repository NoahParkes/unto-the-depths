import type { SaveStatus } from '@utd/core'
import { describe, expect, it } from 'vitest'
import { saveStatusText } from './saveStatusText.ts'

describe('saveStatusText', () => {
  it('words every status', () => {
    const cases: [SaveStatus, string][] = [
      [{ kind: 'saved', revision: 1 }, 'Saved'],
      [{ kind: 'pending', revision: 1 }, 'Unsaved changes'],
      [{ kind: 'saving', revision: 1 }, 'Saving…'],
      [{ kind: 'conflict', revision: 1, currentRevision: 2 }, 'Not saved: changed somewhere else'],
      [{ kind: 'error', revision: 1, message: 'x', retryable: true }, 'Not saved: trying again'],
      [{ kind: 'error', revision: 1, message: 'x', retryable: false }, 'Not saved'],
    ]
    for (const [status, text] of cases) expect(saveStatusText(status)).toBe(text)
  })
})
