import { isRecord } from '@utd/core'
import type { ThemeId } from '../theme/themes.ts'
import {
  AUTO_CONTRAST_THEME_ID,
  AUTO_THEME_ID,
  THEME_PREFERENCES,
  type ThemePreference,
} from './constants.ts'

/**
 * The version of the stored settings layout, written with the settings so that later versions can
 * read older ones.
 */
export const SETTINGS_VERSION = 1

/**
 * The most hint IDs remembered as dismissed, which stops a damaged or hostile entry growing without limit.
 */
export const MAX_DISMISSED_HINTS = 200

/**
 * The longest hint ID accepted.
 */
const MAX_HINT_ID_LENGTH = 100

/**
 * The ways the room panel can show a room.
 */
export const EDITOR_MODES = ['reader', 'editor'] as const

/**
 * A way of showing a room: as plain text to read, or as a form to edit.
 */
export type EditorMode = (typeof EDITOR_MODES)[number]

/**
 * What a person has chosen about how the app looks and behaves.
 *
 * @argument theme The theme, or `auto` to follow the system's contrast setting.
 * @argument reduceEffects Whether to leave out decorative textures and effects.
 * @argument editorMode The way rooms are shown, remembered as the person moves between rooms.
 * @argument showHints Whether to show the small contextual guides.
 * @argument dismissedHints The guides the person has closed, which are not shown again.
 */
export interface Settings {
  readonly theme: ThemePreference
  readonly reduceEffects: boolean
  readonly editorMode: EditorMode
  readonly showHints: boolean
  readonly dismissedHints: readonly string[]
}

/**
 * The settings used until the person changes something.
 */
export const DEFAULT_SETTINGS: Settings = {
  theme: 'auto',
  reduceEffects: false,
  editorMode: 'editor',
  showHints: true,
  dismissedHints: [],
}

/**
 * Reads a value that must be one of a list of choices.
 *
 * @param value The value to read.
 * @param allowed The accepted choices.
 * @param fallback What to use when the value is not one of them.
 * @returns The value if it is accepted, otherwise the fallback.
 */
function readChoice<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.find((candidate) => candidate === value) ?? fallback
}

/**
 * Reads a value that must be true or false.
 *
 * @param value The value to read.
 * @param fallback What to use when the value is not a boolean.
 * @returns The value if it is a boolean, otherwise the fallback.
 */
function readBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback
}

/**
 * Reads a list of short, distinct, non-empty strings. Anything else in the list is dropped.
 *
 * @param value The value to read.
 * @param fallback What to use when the value is not a list.
 * @returns A new list with at most {@link MAX_DISMISSED_HINTS} items.
 */
function readIdList(value: unknown, fallback: readonly string[]): string[] {
  if (!Array.isArray(value)) return [...fallback]
  const ids = value.filter(
    (item): item is string =>
      typeof item === 'string' && item.length > 0 && item.length <= MAX_HINT_ID_LENGTH,
  )
  return [...new Set(ids)].slice(0, MAX_DISMISSED_HINTS)
}

/**
 * Turns untrusted data into valid settings. Each field is checked on its own and falls back on
 * its own, unknown fields are dropped, and nothing here throws.
 *
 * @param input The data to read, such as parsed JSON from storage.
 * @param fallback The settings to take any missing or invalid field from.
 * @returns Valid settings.
 */
export function parseSettings(input: unknown, fallback: Settings = DEFAULT_SETTINGS): Settings {
  const source: Record<string, unknown> = isRecord(input) ? input : {}
  return {
    theme: readChoice(source['theme'], THEME_PREFERENCES, fallback.theme),
    reduceEffects: readBoolean(source['reduceEffects'], fallback.reduceEffects),
    editorMode: readChoice(source['editorMode'], EDITOR_MODES, fallback.editorMode),
    showHints: readBoolean(source['showHints'], fallback.showHints),
    dismissedHints: readIdList(source['dismissedHints'], fallback.dismissedHints),
  }
}

/**
 * Converts settings to the text that is stored.
 *
 * @param settings The settings to store.
 * @returns JSON text that includes the layout version.
 */
export function serializeSettings(settings: Settings): string {
  return JSON.stringify({ version: SETTINGS_VERSION, ...settings })
}

/**
 * Reads settings back from stored text. Missing, unreadable or unexpected text gives the defaults.
 *
 * @param text The stored text, or null if nothing is stored.
 * @returns Valid settings.
 */
export function parseStoredSettings(text: string | null): Settings {
  if (text === null) return DEFAULT_SETTINGS
  try {
    return parseSettings(JSON.parse(text))
  } catch {
    return DEFAULT_SETTINGS
  }
}

/**
 * Tells whether two sets of settings are the same.
 *
 * @param a One set of settings.
 * @param b The other.
 * @returns True if every field is equal.
 */
export function settingsEqual(a: Settings, b: Settings): boolean {
  return (
    a.theme === b.theme &&
    a.reduceEffects === b.reduceEffects &&
    a.editorMode === b.editorMode &&
    a.showHints === b.showHints &&
    a.dismissedHints.length === b.dismissedHints.length &&
    a.dismissedHints.every((hint, index) => hint === b.dismissedHints[index])
  )
}

/**
 * Works out which theme to show.
 *
 * @param preference What the person chose.
 * @param prefersMoreContrast Whether the system is set to ask for more contrast.
 * @returns The theme: the one chosen, or for `auto` the high-contrast theme when the system asks for it.
 */
export function resolveTheme(preference: ThemePreference, prefersMoreContrast: boolean): ThemeId {
  if (preference !== 'auto') return preference
  return prefersMoreContrast ? AUTO_CONTRAST_THEME_ID : AUTO_THEME_ID
}
