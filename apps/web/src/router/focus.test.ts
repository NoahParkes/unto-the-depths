import { describe, expect, it } from 'vitest'
import { shouldMoveFocus } from './focus.ts'
import type { Route } from './routes.ts'

describe('shouldMoveFocus', () => {
  it('does not move focus on the first load', () => {
    expect(shouldMoveFocus(undefined, { name: 'library' })).toBe(false)
  })

  it('moves focus when the page changes, including to a different room of the same dungeon', () => {
    expect(shouldMoveFocus({ name: 'library' }, { name: 'settings' })).toBe(true)
    const room = (roomId: string): Route => ({ name: 'editor', dungeonId: 'd', roomId })
    expect(shouldMoveFocus(room('r1'), room('r2'))).toBe(true)
    expect(shouldMoveFocus(room('r1'), { name: 'editor', dungeonId: 'd', roomId: undefined })).toBe(
      true,
    )
  })

  it('does not move focus when the page is the same, even if it is a different object', () => {
    expect(shouldMoveFocus({ name: 'settings' }, { name: 'settings' })).toBe(false)
    expect(
      shouldMoveFocus(
        { name: 'editor', dungeonId: 'd', roomId: 'r1' },
        { name: 'editor', dungeonId: 'd', roomId: 'r1' },
      ),
    ).toBe(false)
  })
})
