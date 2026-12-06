import { describe, expect, it } from 'vitest'
import { SETTINGS_STORAGE_KEY } from './constants.ts'
import { buildBootScript } from './bootScript.ts'
import { parseStoredSettings, resolveTheme } from './settings.ts'

/**
 * What the browser looks like to the boot script.
 *
 * @argument stored What `localStorage` holds for the settings, or null if nothing.
 * @argument storageBlocked Whether reading `localStorage` throws, as it can when storage is blocked.
 * @argument prefersMoreContrast Whether the system asks for more contrast.
 * @argument brokenMatchMedia Whether `matchMedia` throws.
 */
interface BootEnvironment {
  readonly stored?: string | null | undefined
  readonly storageBlocked?: boolean | undefined
  readonly prefersMoreContrast?: boolean | undefined
  readonly brokenMatchMedia?: boolean | undefined
}

/**
 * Runs the boot script against stand-ins for the browser, and reports the theme it chose.
 *
 * @param environment What the browser looks like.
 * @returns The value the script gave the `data-theme` attribute, or undefined if it set none.
 */
function runBootScript(environment: BootEnvironment): string | undefined {
  const { stored = null, storageBlocked = false, prefersMoreContrast = false } = environment
  const attributes: Record<string, string> = {}
  const localStorage = {
    getItem: (key: string): string | null => {
      if (storageBlocked) throw new Error('blocked')
      return key === SETTINGS_STORAGE_KEY ? stored : null
    },
  }
  const matchMedia = (query: string): { matches: boolean } => {
    if (environment.brokenMatchMedia === true) throw new Error('unavailable')
    return { matches: query === '(prefers-contrast: more)' && prefersMoreContrast }
  }
  const document = {
    documentElement: {
      setAttribute: (name: string, value: string): void => {
        attributes[name] = value
      },
    },
  }
  new Function('localStorage', 'matchMedia', 'document', buildBootScript())(
    localStorage,
    matchMedia,
    document,
  )
  return attributes['data-theme']
}

describe('buildBootScript', () => {
  it('sets the stored theme when it is a real theme, and follows the system otherwise', () => {
    expect(runBootScript({ stored: '{"theme":"high-contrast"}' })).toBe('high-contrast')
    expect(runBootScript({ stored: '{"theme":"gothic"}', prefersMoreContrast: true })).toBe(
      'gothic',
    )
    expect(runBootScript({ stored: '{"theme":"auto"}', prefersMoreContrast: true })).toBe(
      'high-contrast',
    )
    expect(runBootScript({ stored: null })).toBe('gothic')
  })

  it('treats blocked or unreadable storage like empty storage, and never throws', () => {
    expect(runBootScript({ storageBlocked: true })).toBe('gothic')
    expect(runBootScript({ storageBlocked: true, prefersMoreContrast: true })).toBe('high-contrast')
    expect(runBootScript({ stored: 'not json', prefersMoreContrast: true })).toBe('high-contrast')
  })

  it('falls back to the normal theme when the system contrast setting cannot be read', () => {
    expect(runBootScript({ brokenMatchMedia: true })).toBe('gothic')
    expect(runBootScript({ stored: '{"theme":"high-contrast"}', brokenMatchMedia: true })).toBe(
      'high-contrast',
    )
  })

  it('always chooses the same theme as the settings code, for any stored text', () => {
    const stored = [
      null,
      '',
      '{}',
      '{"theme":"auto"}',
      '{"theme":"gothic"}',
      '{"theme":"high-contrast"}',
      '{"theme":"neon"}',
      '{"theme":42}',
      'not json',
      'null',
      '[]',
      '42',
    ]
    for (const text of stored) {
      for (const prefersMoreContrast of [false, true]) {
        const expected = resolveTheme(parseStoredSettings(text).theme, prefersMoreContrast)
        expect(runBootScript({ stored: text, prefersMoreContrast })).toBe(expected)
      }
    }
  })
})
