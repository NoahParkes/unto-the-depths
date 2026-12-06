import { reactive } from '../lib/reactive.svelte.ts'
import { announcer, library, notices, router, settings } from './services.ts'

/**
 * The settings, readable from components.
 */
export const settingsState = reactive(
  () => settings.get(),
  (notify) => settings.subscribe(notify),
)

/**
 * What the live regions should say, readable from components.
 */
export const announcerState = reactive(
  () => announcer.state(),
  (notify) => announcer.subscribe(notify),
)

/**
 * The notices being shown, readable from components.
 */
export const noticesState = reactive(
  () => notices.list(),
  (notify) => notices.subscribe(notify),
)

/**
 * The page showing, readable from components.
 */
export const routerState = reactive(
  () => router.current(),
  (notify) => router.subscribe(notify),
)

/**
 * The library's lists and status, readable from components.
 */
export const libraryState = reactive(
  () => library.state(),
  (notify) => library.subscribe(notify),
)
