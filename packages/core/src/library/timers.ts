/**
 * The timer functions the autosave scheduler needs, passed in so the core stays free of browser
 * and Node typings and tests can control time exactly. In a browser, supply
 * `{ set: (callback, delayMs) => setTimeout(callback, delayMs), clear: (handle) => clearTimeout(handle as number) }`.
 *
 * @argument set Runs a callback once after a delay in milliseconds, and returns a handle for cancelling it.
 * @argument clear Cancels a timer from its handle. Cancelling a timer that has already run does nothing.
 */
export interface TimerPort {
  readonly set: (callback: () => void, delayMs: number) => unknown
  readonly clear: (handle: unknown) => void
}
