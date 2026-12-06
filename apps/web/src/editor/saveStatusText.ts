import type { SaveStatus } from '@utd/core'

/**
 * Gives the words for the save indicator.
 *
 * @param status Where saving stands.
 * @returns A short phrase such as `Saved`.
 */
export function saveStatusText(status: SaveStatus): string {
  switch (status.kind) {
    case 'saved':
      return 'Saved'
    case 'pending':
      return 'Unsaved changes'
    case 'saving':
      return 'Saving…'
    case 'conflict':
      return 'Not saved: changed somewhere else'
    case 'error':
      return status.retryable ? 'Not saved: trying again' : 'Not saved'
  }
}
