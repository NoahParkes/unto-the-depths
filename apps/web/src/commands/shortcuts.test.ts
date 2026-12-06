import { describe, expect, it } from 'vitest'
import {
  detectPlatform,
  formatShortcut,
  matchesShortcut,
  parseShortcut,
  shortcutsConflict,
  type KeyEventLike,
} from './shortcuts.ts'

/**
 * Builds a keyboard event with no modifiers held, with changes applied on top.
 *
 * @param key The key's value.
 * @param changes Fields to replace.
 * @returns The event.
 */
function keyEvent(key: string, changes: Partial<KeyEventLike> = {}): KeyEventLike {
  return {
    key,
    code: '',
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    shiftKey: false,
    ...changes,
  }
}

describe('parseShortcut', () => {
  it('reads letters, named keys and aliases, with modifiers in any case', () => {
    expect(parseShortcut('Mod+Shift+Z')).toEqual({
      key: 'z',
      mod: true,
      ctrl: false,
      meta: false,
      alt: false,
      shift: true,
    })
    expect(parseShortcut('alt+SHIFT+n')).toMatchObject({ key: 'n', alt: true, shift: true })
    expect(parseShortcut('Esc').key).toBe('escape')
    expect(parseShortcut('Ctrl+Space').key).toBe(' ')
    expect(parseShortcut('Mod+Plus').key).toBe('+')
    expect(parseShortcut('?').key).toBe('?')
    expect(parseShortcut('F5').key).toBe('f5')
  })

  it('rejects text that is not a shortcut', () => {
    for (const spec of [
      '',
      '+',
      'Mod+',
      '+K',
      'Shift',
      'Hyper+K',
      'Mod+Mod+K',
      'Ab',
      'F13',
      'Ctrl+Alt+',
    ]) {
      expect(() => parseShortcut(spec)).toThrow(RangeError)
    }
  })
})

describe('matchesShortcut', () => {
  it('treats Mod as Cmd on a Mac and Ctrl elsewhere', () => {
    const undo = parseShortcut('Mod+Z')
    expect(matchesShortcut(undo, keyEvent('z', { ctrlKey: true }), 'other')).toBe(true)
    expect(matchesShortcut(undo, keyEvent('z', { metaKey: true }), 'other')).toBe(false)
    expect(matchesShortcut(undo, keyEvent('z', { metaKey: true }), 'mac')).toBe(true)
    expect(matchesShortcut(undo, keyEvent('z', { ctrlKey: true }), 'mac')).toBe(false)
  })

  it('needs the modifiers to match exactly, and ignores the case of letters', () => {
    const undo = parseShortcut('Mod+Z')
    expect(matchesShortcut(undo, keyEvent('Z', { ctrlKey: true }), 'other')).toBe(true)
    expect(matchesShortcut(undo, keyEvent('z', { ctrlKey: true, shiftKey: true }), 'other')).toBe(
      false,
    )
    expect(matchesShortcut(undo, keyEvent('z', { ctrlKey: true, altKey: true }), 'other')).toBe(
      false,
    )
    expect(matchesShortcut(undo, keyEvent('z'), 'other')).toBe(false)
    expect(matchesShortcut(undo, keyEvent('x', { ctrlKey: true }), 'other')).toBe(false)
  })

  it('does not compare Shift for punctuation, whatever the keyboard layout', () => {
    const help = parseShortcut('?')
    expect(matchesShortcut(help, keyEvent('?', { shiftKey: true }), 'other')).toBe(true)
    expect(matchesShortcut(help, keyEvent('?'), 'other')).toBe(true)
    expect(matchesShortcut(help, keyEvent('?', { ctrlKey: true }), 'other')).toBe(false)
  })

  it('matches Alt shortcuts by the physical key, because Option changes the typed character on a Mac', () => {
    const notice = parseShortcut('Alt+Shift+N')
    const macOption = keyEvent('Ñ', { code: 'KeyN', altKey: true, shiftKey: true })
    expect(matchesShortcut(notice, macOption, 'mac')).toBe(true)
    expect(matchesShortcut(notice, { ...macOption, code: 'KeyM' }, 'mac')).toBe(false)

    const digit = parseShortcut('Alt+1')
    expect(matchesShortcut(digit, keyEvent('¡', { code: 'Digit1', altKey: true }), 'mac')).toBe(
      true,
    )
  })
})

describe('formatShortcut', () => {
  it('writes shortcuts the way each platform shows them', () => {
    const redo = parseShortcut('Mod+Shift+Z')
    expect(formatShortcut(redo, 'other')).toBe('Ctrl+Shift+Z')
    expect(formatShortcut(redo, 'mac')).toBe('⇧⌘Z')
    expect(formatShortcut(parseShortcut('Alt+N'), 'other')).toBe('Alt+N')
    expect(formatShortcut(parseShortcut('Alt+N'), 'mac')).toBe('⌥N')
    expect(formatShortcut(parseShortcut('Esc'), 'other')).toBe('Esc')
    expect(formatShortcut(parseShortcut('Mod+ArrowUp'), 'other')).toBe('Ctrl+↑')
    expect(formatShortcut(parseShortcut('Space'), 'other')).toBe('Space')
  })
})

describe('shortcutsConflict', () => {
  it('finds shortcuts that would fire together on any platform', () => {
    expect(shortcutsConflict(parseShortcut('Mod+Z'), parseShortcut('Ctrl+Z'))).toBe(true)
    expect(shortcutsConflict(parseShortcut('Mod+Z'), parseShortcut('Meta+Z'))).toBe(true)
    expect(shortcutsConflict(parseShortcut('Mod+Z'), parseShortcut('mod+z'))).toBe(true)
    expect(shortcutsConflict(parseShortcut('?'), parseShortcut('Shift+?'))).toBe(true)
  })

  it('does not report shortcuts that differ in a key or a modifier', () => {
    expect(shortcutsConflict(parseShortcut('Mod+Z'), parseShortcut('Mod+Shift+Z'))).toBe(false)
    expect(shortcutsConflict(parseShortcut('Mod+Z'), parseShortcut('Mod+Y'))).toBe(false)
    expect(shortcutsConflict(parseShortcut('Alt+N'), parseShortcut('Mod+N'))).toBe(false)
  })
})

describe('detectPlatform', () => {
  it('recognises Apple devices and treats everything else as other', () => {
    expect(detectPlatform('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)')).toBe('mac')
    expect(detectPlatform('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)')).toBe('mac')
    expect(detectPlatform('Mozilla/5.0 (Windows NT 10.0; Win64; x64)')).toBe('other')
    expect(detectPlatform('Mozilla/5.0 (X11; Linux x86_64)')).toBe('other')
  })
})
