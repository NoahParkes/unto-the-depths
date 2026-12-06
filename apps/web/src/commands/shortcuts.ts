/**
 * The kinds of computer that decide what the `Mod` key means: on a Mac it is Cmd, elsewhere Ctrl.
 */
export type Platform = 'mac' | 'other'

/**
 * Works out the platform from a browser's user agent text.
 *
 * @param userAgent The text from `navigator.userAgent`.
 * @returns `mac` for Apple devices, otherwise `other`.
 */
export function detectPlatform(userAgent: string): Platform {
  return /Mac|iPhone|iPad|iPod/i.test(userAgent) ? 'mac' : 'other'
}

/**
 * A keyboard shortcut that has been read from text.
 *
 * @argument key The main key in lower case, such as `z`, `escape` or `?`.
 * @argument mod Whether the platform's main modifier is needed: Cmd on a Mac and Ctrl elsewhere.
 * @argument ctrl Whether Ctrl is needed on every platform.
 * @argument meta Whether Cmd or the Windows key is needed on every platform.
 * @argument alt Whether Alt, which is Option on a Mac, is needed.
 * @argument shift Whether Shift is needed.
 */
export interface ParsedShortcut {
  readonly key: string
  readonly mod: boolean
  readonly ctrl: boolean
  readonly meta: boolean
  readonly alt: boolean
  readonly shift: boolean
}

/**
 * The parts of a keyboard event that shortcuts look at, so tests can stand in for real events.
 *
 * @argument key The key's value, which depends on the keyboard layout and modifiers.
 * @argument code The physical key, which does not.
 * @argument isComposing Whether the person is in the middle of typing with an input method.
 */
export interface KeyEventLike {
  readonly key: string
  readonly code: string
  readonly ctrlKey: boolean
  readonly metaKey: boolean
  readonly altKey: boolean
  readonly shiftKey: boolean
  readonly isComposing?: boolean | undefined
}

/**
 * Other names that can be used for keys, in lower case.
 */
const KEY_ALIASES: Readonly<Record<string, string>> = {
  space: ' ',
  esc: 'escape',
  up: 'arrowup',
  down: 'arrowdown',
  left: 'arrowleft',
  right: 'arrowright',
  plus: '+',
}

/**
 * The keys that have names rather than being a single character, in lower case.
 */
const NAMED_KEYS = new Set([
  'escape',
  'enter',
  'tab',
  'backspace',
  'delete',
  'home',
  'end',
  'pageup',
  'pagedown',
  'arrowup',
  'arrowdown',
  'arrowleft',
  'arrowright',
])

/**
 * The words that can come before the key.
 */
const MODIFIERS = ['mod', 'ctrl', 'meta', 'alt', 'shift'] as const

/**
 * How keys are shown to people.
 */
const KEY_LABELS: Readonly<Record<string, string>> = {
  ' ': 'Space',
  escape: 'Esc',
  enter: 'Enter',
  tab: 'Tab',
  backspace: 'Backspace',
  delete: 'Delete',
  home: 'Home',
  end: 'End',
  pageup: 'Page Up',
  pagedown: 'Page Down',
  arrowup: '↑',
  arrowdown: '↓',
  arrowleft: '←',
  arrowright: '→',
}

/**
 * Reads a shortcut written as text, such as `Mod+Shift+Z`, `Alt+N`, `?` or `Escape`.
 * Modifiers and key names are not case sensitive.
 *
 * @param spec The shortcut as text, with parts joined by `+`.
 * @returns The shortcut.
 * @throws {RangeError} If the text is not a valid shortcut.
 */
export function parseShortcut(spec: string): ParsedShortcut {
  const tokens = spec.split('+').map((token) => token.trim())
  if (tokens.some((token) => token === '')) {
    throw new RangeError(`'${spec}' is not a valid shortcut`)
  }

  const keyToken = (tokens.at(-1) ?? '').toLowerCase()
  const key = KEY_ALIASES[keyToken] ?? keyToken
  const isFunctionKey = /^f([1-9]|1[0-2])$/.test(key)
  if (key.length !== 1 && !NAMED_KEYS.has(key) && !isFunctionKey) {
    throw new RangeError(`'${spec}' does not end in a key that shortcuts can use`)
  }

  const used = new Set<string>()
  for (const token of tokens.slice(0, -1)) {
    const modifier = MODIFIERS.find((candidate) => candidate === token.toLowerCase())
    if (modifier === undefined || used.has(modifier)) {
      throw new RangeError(`'${spec}' has a modifier that is unknown or repeated`)
    }
    used.add(modifier)
  }

  return {
    key,
    mod: used.has('mod'),
    ctrl: used.has('ctrl'),
    meta: used.has('meta'),
    alt: used.has('alt'),
    shift: used.has('shift'),
  }
}

/**
 * Works out which modifier keys a shortcut needs on a platform, with `Mod` resolved.
 *
 * @param shortcut The shortcut.
 * @param platform The platform.
 * @returns Whether Ctrl, Meta, Alt and Shift are each needed.
 */
function requiredModifiers(
  shortcut: ParsedShortcut,
  platform: Platform,
): { ctrl: boolean; meta: boolean; alt: boolean; shift: boolean } {
  return {
    ctrl: shortcut.ctrl || (shortcut.mod && platform !== 'mac'),
    meta: shortcut.meta || (shortcut.mod && platform === 'mac'),
    alt: shortcut.alt,
    shift: shortcut.shift,
  }
}

/**
 * Tells whether Shift is left out when matching a key. For punctuation, whether Shift is held
 * depends on the keyboard layout, such as the `?` on a US keyboard, so it is not compared.
 *
 * @param key The shortcut's key.
 * @returns True for a single character that is not a letter or a digit.
 */
function ignoresShift(key: string): boolean {
  return key.length === 1 && !/[a-z0-9]/.test(key)
}

/**
 * Tells whether an event is for a shortcut's key. With Alt held, a letter or digit is matched by
 * its physical key, because on a Mac, Option changes the character a key types.
 *
 * @param shortcut The shortcut.
 * @param event The keyboard event.
 * @returns True if the key matches.
 */
function keyMatches(shortcut: ParsedShortcut, event: KeyEventLike): boolean {
  if (event.key.toLowerCase() === shortcut.key) return true
  if (!shortcut.alt) return false
  if (/^[a-z]$/.test(shortcut.key)) return event.code === `Key${shortcut.key.toUpperCase()}`
  if (/^[0-9]$/.test(shortcut.key)) return event.code === `Digit${shortcut.key}`
  return false
}

/**
 * Tells whether a keyboard event is a shortcut being pressed. The modifier keys must match exactly,
 * so `Mod+Z` does not match when Shift is also held.
 *
 * @param shortcut The shortcut.
 * @param event The keyboard event.
 * @param platform The platform, which decides what `Mod` means.
 * @returns True if the event is the shortcut.
 */
export function matchesShortcut(
  shortcut: ParsedShortcut,
  event: KeyEventLike,
  platform: Platform,
): boolean {
  const needed = requiredModifiers(shortcut, platform)
  if (!keyMatches(shortcut, event)) return false
  if (event.ctrlKey !== needed.ctrl || event.metaKey !== needed.meta) return false
  if (event.altKey !== needed.alt) return false
  return ignoresShift(shortcut.key) || event.shiftKey === needed.shift
}

/**
 * Writes a shortcut the way people expect to see it on a platform: `Ctrl+Shift+Z`, or `⇧⌘Z` on a Mac.
 *
 * @param shortcut The shortcut.
 * @param platform The platform.
 * @returns The text to show.
 */
export function formatShortcut(shortcut: ParsedShortcut, platform: Platform): string {
  const needed = requiredModifiers(shortcut, platform)
  const key = KEY_LABELS[shortcut.key] ?? shortcut.key.toUpperCase()

  if (platform === 'mac') {
    return `${needed.ctrl ? '⌃' : ''}${needed.alt ? '⌥' : ''}${needed.shift ? '⇧' : ''}${needed.meta ? '⌘' : ''}${key}`
  }
  const parts: string[] = []
  if (needed.ctrl) parts.push('Ctrl')
  if (needed.alt) parts.push('Alt')
  if (needed.shift) parts.push('Shift')
  if (needed.meta) parts.push('Meta')
  parts.push(key)
  return parts.join('+')
}

/**
 * Tells whether two shortcuts would both react to the same key press on any platform.
 *
 * @param a One shortcut.
 * @param b The other.
 * @returns True if pressing the keys of one would also trigger the other.
 */
export function shortcutsConflict(a: ParsedShortcut, b: ParsedShortcut): boolean {
  if (a.key !== b.key) return false
  return (['mac', 'other'] as const).some((platform) => {
    const first = requiredModifiers(a, platform)
    const second = requiredModifiers(b, platform)
    return (
      first.ctrl === second.ctrl &&
      first.meta === second.meta &&
      first.alt === second.alt &&
      (ignoresShift(a.key) || first.shift === second.shift)
    )
  })
}
