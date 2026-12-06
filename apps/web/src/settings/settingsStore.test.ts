import { describe, expect, it } from 'vitest'
import { SETTINGS_STORAGE_KEY } from './constants.ts'
import { DEFAULT_SETTINGS, serializeSettings, type Settings } from './settings.ts'
import { createSettingsStore, type KeyValueStorage } from './settingsStore.ts'

/**
 * Creates storage that keeps its data in a map the test can inspect.
 *
 * @param initial Entries to start with.
 * @returns The storage and its map.
 */
function createFakeStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial))
  const storage: KeyValueStorage = {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value)
    },
  }
  return { storage, data }
}

/**
 * Creates storage that refuses every read and write, as a browser can when storage is blocked or full.
 *
 * @returns The storage.
 */
function createBrokenStorage(): KeyValueStorage {
  return {
    getItem: () => {
      throw new Error('blocked')
    },
    setItem: () => {
      throw new Error('full')
    },
  }
}

describe('createSettingsStore', () => {
  it('starts with the defaults, and loads what is stored', () => {
    expect(createSettingsStore({ storage: createFakeStorage().storage }).get()).toEqual(
      DEFAULT_SETTINGS,
    )

    const stored = serializeSettings({ ...DEFAULT_SETTINGS, theme: 'high-contrast' })
    const { storage } = createFakeStorage({ [SETTINGS_STORAGE_KEY]: stored })
    expect(createSettingsStore({ storage }).get().theme).toBe('high-contrast')
  })

  it('works without storage, for the session only', () => {
    const store = createSettingsStore()
    expect(store.isPersisting()).toBe(false)
    store.update({ showHints: false })
    expect(store.get().showHints).toBe(false)
  })

  it('changes settings, saves them and tells listeners once', () => {
    const { storage, data } = createFakeStorage()
    const store = createSettingsStore({ storage })
    const seen: Settings[] = []
    store.subscribe((settings) => seen.push(settings))

    store.update({ theme: 'high-contrast' })

    expect(store.get().theme).toBe('high-contrast')
    expect(seen).toEqual([store.get()])
    expect(JSON.parse(data.get(SETTINGS_STORAGE_KEY) ?? 'null')).toMatchObject({
      theme: 'high-contrast',
    })
    expect(store.isPersisting()).toBe(true)
  })

  it('does nothing, and tells no one, when an update changes nothing', () => {
    const { storage } = createFakeStorage()
    const store = createSettingsStore({ storage })
    const before = store.get()
    const seen: Settings[] = []
    store.subscribe((settings) => seen.push(settings))

    store.update({})
    store.update({ theme: before.theme, showHints: before.showHints })

    expect(store.get()).toBe(before)
    expect(seen).toEqual([])
  })

  it('keeps the current value when an update contains an invalid one', () => {
    const store = createSettingsStore({ storage: createFakeStorage().storage })
    store.update({ theme: 'high-contrast' })
    store.update({ theme: 'neon', editorMode: 'wild' } as never)
    expect(store.get().theme).toBe('high-contrast')
    expect(store.get().editorMode).toBe(DEFAULT_SETTINGS.editorMode)
  })

  it('restores the defaults on reset', () => {
    const { storage, data } = createFakeStorage()
    const store = createSettingsStore({ storage })
    store.update({ theme: 'gothic', reduceEffects: true })

    store.reset()

    expect(store.get()).toEqual(DEFAULT_SETTINGS)
    expect(JSON.parse(data.get(SETTINGS_STORAGE_KEY) ?? 'null')).toMatchObject({ theme: 'auto' })
  })

  it('picks up changes made in storage by another tab when reloaded, and tells listeners only if something changed', () => {
    const { storage, data } = createFakeStorage()
    const store = createSettingsStore({ storage })
    const seen: Settings[] = []
    store.subscribe((settings) => seen.push(settings))

    data.set(SETTINGS_STORAGE_KEY, serializeSettings({ ...DEFAULT_SETTINGS, editorMode: 'reader' }))
    store.reload()
    store.reload()

    expect(store.get().editorMode).toBe('reader')
    expect(seen).toHaveLength(1)
  })

  it('stops telling a listener after it unsubscribes', () => {
    const store = createSettingsStore({ storage: createFakeStorage().storage })
    const seen: Settings[] = []
    const unsubscribe = store.subscribe((settings) => seen.push(settings))

    store.update({ showHints: false })
    unsubscribe()
    store.update({ showHints: true })

    expect(seen).toHaveLength(1)
  })

  it('treats unreadable storage as empty, and keeps working when saving fails', () => {
    const store = createSettingsStore({ storage: createBrokenStorage() })
    expect(store.get()).toEqual(DEFAULT_SETTINGS)
    expect(store.isPersisting()).toBe(false)

    store.update({ showHints: false })

    expect(store.get().showHints).toBe(false)
    expect(store.isPersisting()).toBe(false)
  })

  it('reports that saving works again after a failed write is followed by a good one', () => {
    let failures = 1
    const { storage } = createFakeStorage()
    const flaky: KeyValueStorage = {
      getItem: (key) => storage.getItem(key),
      setItem: (key, value) => {
        if (failures > 0) {
          failures -= 1
          throw new Error('full')
        }
        storage.setItem(key, value)
      },
    }
    const store = createSettingsStore({ storage: flaky })

    store.update({ showHints: false })
    expect(store.isPersisting()).toBe(false)
    store.update({ showHints: true })
    expect(store.isPersisting()).toBe(true)
  })
})
