import { SETTINGS_STORAGE_KEY } from './constants.ts'
import {
  DEFAULT_SETTINGS,
  parseSettings,
  parseStoredSettings,
  serializeSettings,
  settingsEqual,
  type Settings,
} from './settings.ts'

/**
 * The part of the browser's `localStorage` that settings need, so tests and other kinds of storage
 * can stand in for it.
 */
export interface KeyValueStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

/**
 * Choices for a settings store.
 *
 * @argument storage Where settings are kept. When it is missing, settings last for the session only.
 * @argument key The storage key. Defaults to {@link SETTINGS_STORAGE_KEY}.
 */
export interface SettingsStoreOptions {
  readonly storage?: KeyValueStorage | undefined
  readonly key?: string | undefined
}

/**
 * Holds the person's settings, saves them and tells listeners about changes.
 */
export interface SettingsStore {
  /**
   * Reads the current settings. The same object is returned until something changes.
   *
   * @returns The settings.
   */
  get(): Settings

  /**
   * Changes some settings. Invalid values are ignored and the current value kept. Nothing happens,
   * and no one is told, when the result is the same as before.
   *
   * @param patch The fields to change.
   */
  update(patch: Partial<Settings>): void

  /**
   * Restores every setting to its default.
   */
  reset(): void

  /**
   * Reads the settings from storage again, for when another tab may have changed them.
   */
  reload(): void

  /**
   * Asks to be told whenever the settings change.
   *
   * @param listener Called with the new settings.
   * @returns A function that stops the notifications.
   */
  subscribe(listener: (settings: Settings) => void): () => void

  /**
   * Tells whether changes are being saved. It is false when storage is missing or blocked, in which
   * case settings still work but are lost when the page closes.
   *
   * @returns True if the last read or write of storage worked.
   */
  isPersisting(): boolean
}

/**
 * Creates a settings store that loads from storage straight away.
 *
 * @param options Choices for the store.
 * @returns The store.
 */
export function createSettingsStore(options: SettingsStoreOptions = {}): SettingsStore {
  const { storage } = options
  const key = options.key ?? SETTINGS_STORAGE_KEY
  const listeners = new Set<(settings: Settings) => void>()
  let persisting = storage !== undefined

  /**
   * Reads settings from storage.
   *
   * @returns The stored settings, or the defaults when storage is missing, blocked or unreadable.
   */
  function readStored(): Settings {
    if (storage === undefined) return DEFAULT_SETTINGS
    try {
      return parseStoredSettings(storage.getItem(key))
    } catch {
      persisting = false
      return DEFAULT_SETTINGS
    }
  }

  /**
   * Writes settings to storage, noting whether that worked.
   *
   * @param settings The settings to store.
   */
  function write(settings: Settings): void {
    if (storage === undefined) return
    try {
      storage.setItem(key, serializeSettings(settings))
      persisting = true
    } catch {
      persisting = false
    }
  }

  let current = readStored()

  /**
   * Tells every listener about the current settings.
   */
  function notify(): void {
    for (const listener of [...listeners]) listener(current)
  }

  /**
   * Makes new settings current, stores them and tells listeners, unless nothing changed.
   *
   * @param next The new settings.
   */
  function replace(next: Settings): void {
    if (settingsEqual(next, current)) return
    current = next
    write(next)
    notify()
  }

  return {
    /**
     * Reads the current settings.
     *
     * @returns The settings.
     */
    get() {
      return current
    },

    /**
     * Changes some settings.
     *
     * @param patch The fields to change.
     */
    update(patch) {
      replace(parseSettings({ ...current, ...patch }, current))
    },

    /**
     * Restores every setting to its default.
     */
    reset() {
      replace(DEFAULT_SETTINGS)
    },

    /**
     * Reads the settings from storage again.
     */
    reload() {
      const next = readStored()
      if (settingsEqual(next, current)) return
      current = next
      notify()
    },

    /**
     * Asks to be told about changes.
     *
     * @param listener Called with the new settings.
     * @returns A function that stops the notifications.
     */
    subscribe(listener) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },

    /**
     * Tells whether changes are being saved.
     *
     * @returns True if the last read or write of storage worked.
     */
    isPersisting() {
      return persisting
    },
  }
}
