import type { TimerPort } from '@utd/core'
import { createAnnouncer } from '../announce/announcer.ts'
import { createNoticeStore } from '../announce/notices.ts'
import { createCommandRegistry } from '../commands/registry.ts'
import { detectPlatform } from '../commands/shortcuts.ts'
import { createSettingsStore, type KeyValueStorage } from '../settings/settingsStore.ts'
import { createRouter, type LocationPort } from '../router/router.ts'

/**
 * Timers backed by the browser.
 */
const browserTimers: TimerPort = {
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
