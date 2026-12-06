import type { TimerPort } from '@utd/core'

/**
 * How long, in milliseconds, a message stays in the live region before it is cleared. Clearing keeps
 * old text from being read again when someone browses the page with a screen reader.
 */
export const DEFAULT_CLEAR_AFTER_MS = 5000

/**
 * A character that is invisible and silent, added to alternate messages so that saying the same
 * thing twice still changes the region's text, which is what makes screen readers announce it.
 */
const ALTERNATE_SUFFIX = '\u00A0'

/**
 * How urgently a message is announced: `polite` waits for the screen reader to finish speaking,
 * and `assertive` interrupts it, so it is kept for errors and warnings.
 */
export type Politeness = 'polite' | 'assertive'

/**
 * The text currently shown in each live region.
 *
 * @argument polite The text of the polite region.
 * @argument assertive The text of the assertive region.
 */
export interface AnnouncerState {
  readonly polite: string
  readonly assertive: string
}

/**
 * Sends short messages to screen reader users through live regions.
 */
export interface Announcer {
  /**
   * Announces a message. Empty messages are ignored.
   *
   * @param message The message to announce.
   * @param politeness How urgently to announce it. Defaults to `polite`.
   */
  announce(message: string, politeness?: Politeness): void

  /**
   * Reads the text the live regions should show now.
   *
   * @returns The text for each region.
   */
  state(): AnnouncerState

  /**
   * Asks to be told whenever the text of a region changes.
   *
   * @param listener Called after each change.
   * @returns A function that stops the notifications.
   */
  subscribe(listener: () => void): () => void
}

/**
 * Choices for an announcer.
 *
 * @argument timers The timer functions to use, for clearing messages.
 * @argument clearAfterMs How long a message stays. Defaults to {@link DEFAULT_CLEAR_AFTER_MS}.
 */
export interface AnnouncerOptions {
  readonly timers: TimerPort
  readonly clearAfterMs?: number | undefined
}

/**
 * Creates an announcer.
 *
 * @param options Choices for the announcer.
 * @returns The announcer.
 */
export function createAnnouncer(options: AnnouncerOptions): Announcer {
  const clearAfterMs = options.clearAfterMs ?? DEFAULT_CLEAR_AFTER_MS
  const listeners = new Set<() => void>()
  const counts: Record<Politeness, number> = { polite: 0, assertive: 0 }
  const handles: Record<Politeness, unknown> = { polite: undefined, assertive: undefined }
  let current: AnnouncerState = { polite: '', assertive: '' }

  /**
   * Shows text in one region and tells listeners.
   *
   * @param politeness Which region to change.
   * @param text The text to show.
   */
  function setText(politeness: Politeness, text: string): void {
    current =
      politeness === 'polite' ? { ...current, polite: text } : { ...current, assertive: text }
    for (const listener of [...listeners]) listener()
  }

  return {
    /**
     * Announces a message.
     *
     * @param message The message to announce.
     * @param politeness How urgently to announce it.
     */
    announce(message, politeness = 'polite') {
      const text = message.trim()
      if (text === '') return

      counts[politeness] += 1
      timersClear(politeness)
      setText(politeness, counts[politeness] % 2 === 0 ? `${text}${ALTERNATE_SUFFIX}` : text)
      handles[politeness] = options.timers.set(() => {
        handles[politeness] = undefined
        setText(politeness, '')
      }, clearAfterMs)
    },

    /**
     * Reads the text the live regions should show now.
     *
     * @returns The text for each region.
     */
    state() {
      return current
    },

    /**
     * Asks to be told about changes.
     *
     * @param listener Called after each change.
     * @returns A function that stops the notifications.
     */
    subscribe(listener) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
  }

  /**
   * Cancels the pending clear of one region, if there is one.
   *
   * @param politeness Which region.
   */
  function timersClear(politeness: Politeness): void {
    if (handles[politeness] === undefined) return
    options.timers.clear(handles[politeness])
    handles[politeness] = undefined
  }
}
