import { describe, expect, it } from 'vitest'
import { THEME_IDS } from '../theme/themes.ts'
import { AUTO_CONTRAST_THEME_ID, AUTO_THEME_ID, THEME_PREFERENCES } from './constants.ts'
import {
  DEFAULT_SETTINGS,
  MAX_DISMISSED_HINTS,
  SETTINGS_VERSION,
  parseSettings,
  parseStoredSettings,
  resolveTheme,
  serializeSettings,
  settingsEqual,
  type Settings,
} from './settings.ts'

describe('theme preferences', () => {
  it('offer automatic selection and every theme, and the automatic choices are real themes', () => {
    expect(THEME_PREFERENCES).toEqual(['auto', ...THEME_IDS])
    expect(THEME_IDS).toContain(AUTO_THEME_ID)
    expect(THEME_IDS).toContain(AUTO_CONTRAST_THEME_ID)
  })
})

describe('parseSettings', () => {
  it('gives the defaults for anything that is not an object, and for an empty object', () => {
    for (const input of [undefined, null, 42, 'text', [], {}]) {
      expect(parseSettings(input)).toEqual(DEFAULT_SETTINGS)
    }
  })

  it('reads every valid field', () => {
    const input = {
      theme: 'high-contrast',
      reduceEffects: true,
      editorMode: 'reader',
      showHints: false,
      dismissedHints: ['a', 'b'],
    }
    expect(parseSettings(input)).toEqual(input)
  })

  it('falls back for each invalid field on its own, taking the value from the given fallback', () => {
    const fallback: Settings = {
      ...DEFAULT_SETTINGS,
      theme: 'gothic',
      editorMode: 'reader',
      showHints: false,
    }
    const input = {
      theme: 'neon',
      reduceEffects: 'yes',
      editorMode: 42,
      showHints: null,
      dismissedHints: 'x',
    }
    expect(parseSettings(input, fallback)).toEqual({
      theme: 'gothic',
      reduceEffects: false,
      editorMode: 'reader',
      showHints: false,
      dismissedHints: [],
    })
  })

  it('cleans the list of dismissed hints and limits its length', () => {
    const messy = ['a', 'a', '', 'x'.repeat(101), 5, null, 'b']
    expect(parseSettings({ dismissedHints: messy }).dismissedHints).toEqual(['a', 'b'])

    const many = Array.from({ length: 300 }, (_, index) => `hint-${index}`)
    expect(parseSettings({ dismissedHints: many }).dismissedHints).toHaveLength(MAX_DISMISSED_HINTS)
  })

  it('ignores unknown fields and a __proto__ key, and never touches the shared prototype', () => {
    const hostile: unknown = JSON.parse(
      '{"__proto__": {"theme": "gothic"}, "extra": 1, "theme": "high-contrast"}',
    )
    const result = parseSettings(hostile)
    expect(Object.keys(result).sort()).toEqual([
      'dismissedHints',
      'editorMode',
      'reduceEffects',
      'showHints',
      'theme',
    ])
    expect(result.theme).toBe('high-contrast')
    expect(({} as Record<string, unknown>)['theme']).toBeUndefined()
  })
})

describe('stored settings', () => {
  it('round trip, with the layout version written alongside', () => {
    const changed: Settings = {
      theme: 'gothic',
      reduceEffects: true,
      editorMode: 'reader',
      showHints: false,
      dismissedHints: ['welcome'],
    }
    const text = serializeSettings(changed)
    expect(JSON.parse(text)).toMatchObject({ version: SETTINGS_VERSION, theme: 'gothic' })
    expect(parseStoredSettings(text)).toEqual(changed)
  })

  it('give the defaults when nothing is stored or the text is not usable', () => {
    for (const text of [null, '', 'not json', 'null', '[]', '42']) {
      expect(parseStoredSettings(text)).toEqual(DEFAULT_SETTINGS)
    }
  })
})

describe('settingsEqual', () => {
  it('compares every field, including the list of hints', () => {
    expect(settingsEqual(DEFAULT_SETTINGS, { ...DEFAULT_SETTINGS })).toBe(true)
    expect(settingsEqual(DEFAULT_SETTINGS, { ...DEFAULT_SETTINGS, theme: 'gothic' })).toBe(false)
    expect(settingsEqual(DEFAULT_SETTINGS, { ...DEFAULT_SETTINGS, reduceEffects: true })).toBe(
      false,
    )
    expect(settingsEqual(DEFAULT_SETTINGS, { ...DEFAULT_SETTINGS, editorMode: 'reader' })).toBe(
      false,
    )
    expect(settingsEqual(DEFAULT_SETTINGS, { ...DEFAULT_SETTINGS, showHints: false })).toBe(false)
    const withHints = { ...DEFAULT_SETTINGS, dismissedHints: ['a', 'b'] }
    expect(settingsEqual(withHints, { ...withHints, dismissedHints: ['a', 'b'] })).toBe(true)
    expect(settingsEqual(withHints, { ...withHints, dismissedHints: ['a', 'c'] })).toBe(false)
    expect(settingsEqual(withHints, { ...withHints, dismissedHints: ['a'] })).toBe(false)
  })
})

describe('resolveTheme', () => {
  it('uses the chosen theme whatever the system asks for', () => {
    for (const prefersMoreContrast of [false, true]) {
      expect(resolveTheme('gothic', prefersMoreContrast)).toBe('gothic')
      expect(resolveTheme('high-contrast', prefersMoreContrast)).toBe('high-contrast')
    }
  })

  it('follows the system contrast setting when the choice is automatic', () => {
    expect(resolveTheme('auto', false)).toBe(AUTO_THEME_ID)
    expect(resolveTheme('auto', true)).toBe(AUTO_CONTRAST_THEME_ID)
  })
})
