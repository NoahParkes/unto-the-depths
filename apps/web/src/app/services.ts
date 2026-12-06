import {
  createLibraryStore,
  createRandomIdGenerator,
  type FillRandomBytes,
  type TimerPort,
} from '@utd/core'
import { createAnnouncer } from '../announce/announcer.ts'
import { createNoticeStore } from '../announce/notices.ts'
import { createCommandRegistry } from '../commands/registry.ts'
import { detectPlatform } from '../commands/shortcuts.ts'
import { createSettingsStore, type KeyValueStorage } from '../settings/settingsStore.ts'
import { createRouter, type LocationPort } from '../router/router.ts'
import { createIdbBackend } from '@utd/store-idb'
import { createLibraryService } from '../library/libraryService.ts'

/**
 * Timers backed by the browser.
 */
export const browserTimers: TimerPort = {
  set: (callback, delayMs) => setTimeout(callback, delayMs),
  clear: (handle) => clearTimeout(handle as number),
}

/**
 * Finds the browser's local storage. Merely reading it can throw, when the person has blocked
 * storage, so a missing result means settings last for the session only.
 *
 * @returns The storage, or undefined if the browser will not give access to it.
 */
function findLocalStorage(): KeyValueStorage | undefined {
  try {
    return window.localStorage
  } catch {
    return undefined
  }
}

/**
 * The person's settings.
 */
export const settings = createSettingsStore({ storage: findLocalStorage() })

/**
 * The screen reader announcer.
 */
export const announcer = createAnnouncer({ timers: browserTimers })

/**
 * The notices being shown. Each new one is also announced.
 */
export const notices = createNoticeStore({
  timers: browserTimers,
  announce: (message, politeness) => announcer.announce(message, politeness),
})

/**
 * The commands the app offers.
 */
export const commands = createCommandRegistry()

/**
 * The kind of computer, which decides what shortcuts look like and what `Mod` means.
 */
export const platform = detectPlatform(navigator.userAgent)

/**
 * Reads and changes the address of the page in the browser.
 */
const browserLocation: LocationPort = {
  getHash: () => window.location.hash,
  setHash: (hash) => {
    window.location.hash = hash
  },
  onChange: (listener) => {
    window.addEventListener('hashchange', listener)
    return () => window.removeEventListener('hashchange', listener)
  },
}

/**
 * Tracks which page is showing.
 */
export const router = createRouter(browserLocation)

/**
 * Fills bytes with random values from the browser. The core only ever allocates plain
 * `ArrayBuffer`-backed arrays, which is what the browser's function accepts, but the core's type
 * is the general one, so the narrower type is stated here.
 *
 * @param bytes The bytes to fill.
 * @returns The same bytes.
 */
const fillRandomBytes: FillRandomBytes = (bytes) => {
  crypto.getRandomValues(bytes as Uint8Array<ArrayBuffer>)
  return bytes
}

/**
 * The library store, which keeps dungeons in the browser's IndexedDB. The database is opened on first use.
 */
export const libraryStore = createLibraryStore(createIdbBackend(), () => Date.now())

/**
 * The library of dungeons that the library page shows.
 */
export const library = createLibraryService({
  store: libraryStore,
  newId: createRandomIdGenerator(fillRandomBytes),
  notices,
})

/**
 * Produces the IDs of new dungeons, rooms and everything else, as random version 4 UUIDs.
 */
export const newId = createRandomIdGenerator(fillRandomBytes)
