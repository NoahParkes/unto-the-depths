import { describe, expect, it } from 'vitest'
import { commandMayRun, isTextEntryTarget, shouldHandleKey } from './keyboard.ts'
import type { KeyEventLike } from './shortcuts.ts'

/**
 * Builds a keyboard event with no modifiers held, with changes applied on top.
 *
 * @param changes Fields to replace.
 * @returns The event.
 */
function keyEvent(changes: Partial<KeyEventLike> = {}): KeyEventLike {
  return {
    key: 'a',
    code: 'KeyA',
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    shiftKey: false,
    ...changes,
  }
}

const field = { tagName: 'INPUT', isContentEditable: false }
const page = { tagName: 'DIV', isContentEditable: false }

describe('isTextEntryTarget', () => {
  it('is true for text fields, selects and editable text, and false for anything else', () => {
    for (const tagName of ['INPUT', 'TEXTAREA', 'SELECT', 'input']) {
      expect(isTextEntryTarget({ tagName, isContentEditable: false })).toBe(true)
    }
    expect(isTextEntryTarget({ tagName: 'DIV', isContentEditable: true })).toBe(true)
    expect(isTextEntryTarget(page)).toBe(false)
    expect(isTextEntryTarget({ tagName: 'BUTTON', isContentEditable: false })).toBe(false)
    expect(isTextEntryTarget(null)).toBe(false)
  })
})

describe('shouldHandleKey', () => {
  it('allows any key press outside text entry', () => {
    expect(shouldHandleKey(keyEvent(), page)).toBe(true)
    expect(shouldHandleKey(keyEvent(), null)).toBe(true)
  })

  it('allows only presses with Ctrl, Cmd or Alt inside text entry, so typing is never taken over', () => {
    expect(shouldHandleKey(keyEvent(), field)).toBe(false)
    expect(shouldHandleKey(keyEvent({ shiftKey: true }), field)).toBe(false)
    expect(shouldHandleKey(keyEvent({ ctrlKey: true }), field)).toBe(true)
    expect(shouldHandleKey(keyEvent({ metaKey: true }), field)).toBe(true)
    expect(shouldHandleKey(keyEvent({ altKey: true }), field)).toBe(true)
  })

  it('never handles presses made while an input method is composing text', () => {
    expect(shouldHandleKey(keyEvent({ isComposing: true }), page)).toBe(false)
    expect(shouldHandleKey(keyEvent({ isComposing: true, ctrlKey: true }), field)).toBe(false)
  })
})

describe('commandMayRun', () => {
  it('lets any command run outside a text field', () => {
    expect(commandMayRun({}, page)).toBe(true)
    expect(commandMayRun({}, null)).toBe(true)
  })

  it('lets only commands that opt in run inside a text field', () => {
    expect(commandMayRun({}, field)).toBe(false)
    expect(commandMayRun({ allowInTextEntry: false }, field)).toBe(false)
    expect(commandMayRun({ allowInTextEntry: true }, field)).toBe(true)
  })
})
