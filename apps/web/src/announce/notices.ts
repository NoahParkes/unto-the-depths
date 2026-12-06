import type { TimerPort } from '@utd/core'
import type { Politeness } from './announcer.ts'

/**
 * The kinds of notice. Each is shown with its name as well as its colour, so meaning never depends on colour alone.
 */
export const NOTICE_KINDS = ['info', 'success', 'warning', 'error'] as const

/**
 * A kind of notice.
 */
export type NoticeKind = (typeof NOTICE_KINDS)[number]

/**
 * The most notices shown at once. Older ones are removed to make room.
 */
export const DEFAULT_MAX_VISIBLE_NOTICES = 3

/**
 * Something the person can do from a notice, such as undoing a change.
 *
 * @argument label The button's text.
 * @argument run What the button does.
 */
export interface NoticeAction {
  readonly label: string
  readonly run: () => void
}

/**
 * What is needed to show a notice.
 *
 * @argument message What to tell the person.
 * @argument kind The kind of notice. Defaults to `info`.
 * @argument action A button to show with it, if any.
 * @argument timeoutMs How long to show it before it goes away by itself. When it is missing, the notice stays until it is dismissed.
 */
export interface NoticeInput {
  readonly message: string
  readonly kind?: NoticeKind | undefined
  readonly action?: NoticeAction | undefined
  readonly timeoutMs?: number | undefined
}

/**
 * A notice that is being shown.
 *
 * @argument id A number that identifies it.
 * @argument kind The kind of notice.
 * @argument message What it says.
 * @argument action Its button, if any.
 * @argument timeoutMs How long it stays, or undefined if it stays until dismissed.
 */
export interface Notice {
  readonly id: number
  readonly kind: NoticeKind
  readonly message: string
  readonly action: NoticeAction | undefined
  readonly timeoutMs: number | undefined
}

/**
 * Choices for a notice store.
 *
 * @argument timers The timer functions to use, for notices that go away by themselves.
 * @argument announce Called with each new notice's message so it can be spoken to screen reader users. Errors and warnings are `assertive`.
 * @argument maxVisible The most notices shown at once. Defaults to {@link DEFAULT_MAX_VISIBLE_NOTICES}.
 */
export interface NoticeStoreOptions {
  readonly timers: TimerPort
  readonly announce?: ((message: string, politeness: Politeness) => void) | undefined
  readonly maxVisible?: number | undefined
}

/**
 * Holds the notices being shown.
 */
export interface NoticeStore {
  /**
   * Shows a notice, and announces it.
   *
   * @param input What to show.
   * @returns The new notice's ID.
   * @throws {RangeError} If the message is blank or the timeout is not a number of at least 0.
   */
  show(input: NoticeInput): number

  /**
   * Removes a notice. Nothing happens for an ID that is not showing.
   *
   * @param id The notice's ID.
   */
  dismiss(id: number): void

  /**
   * Pauses a notice's timeout, for while it is hovered or has keyboard focus.
   *
   * @param id The notice's ID.
   */
  hold(id: number): void

  /**
   * Restarts a paused notice's timeout from the beginning.
   *
   * @param id The notice's ID.
   */
  release(id: number): void

  /**
   * Removes a notice and then runs its action. Nothing happens for an ID that is not showing or
   * a notice with no action.
   *
   * @param id The notice's ID.
   */
  runAction(id: number): void

  /**
   * Reads the notices being shown, oldest first. The same array is returned until something changes.
   *
   * @returns The notices.
   */
  list(): readonly Notice[]

  /**
   * Asks to be told whenever the list changes.
   *
   * @param listener Called after each change.
   * @returns A function that stops the notifications.
   */
  subscribe(listener: () => void): () => void
}

/**
 * Creates a notice store.
 *
 * @param options Choices for the store.
 * @returns The store.
 * @throws {RangeError} If the maximum is not a whole number of at least 1.
 */
export function createNoticeStore(options: NoticeStoreOptions): NoticeStore {
  const maxVisible = options.maxVisible ?? DEFAULT_MAX_VISIBLE_NOTICES
  if (!Number.isInteger(maxVisible) || maxVisible < 1) {
    throw new RangeError(`maxVisible must be a whole number of at least 1, received ${maxVisible}`)
  }

  const listeners = new Set<() => void>()
  const handles = new Map<number, unknown>()
  let notices: readonly Notice[] = []
  let nextId = 1

  /**
   * Tells every listener the list changed.
   */
  function notify(): void {
    for (const listener of [...listeners]) listener()
  }

  /**
   * Cancels a notice's timer, if it has one running.
   *
   * @param id The notice's ID.
   */
  function stopTimer(id: number): void {
    if (!handles.has(id)) return
    options.timers.clear(handles.get(id))
    handles.delete(id)
  }

  /**
   * Removes a notice without telling listeners.
   *
   * @param id The notice's ID.
   * @returns True if the notice was showing.
   */
  function remove(id: number): boolean {
    stopTimer(id)
    const before = notices.length
    notices = notices.filter((notice) => notice.id !== id)
    return notices.length !== before
  }

  /**
   * Starts a notice's timer, if it has a timeout.
   *
   * @param notice The notice.
   */
  function startTimer(notice: Notice): void {
    if (notice.timeoutMs === undefined) return
    handles.set(
      notice.id,
      options.timers.set(() => {
        handles.delete(notice.id)
        if (remove(notice.id)) notify()
      }, notice.timeoutMs),
    )
  }

  return {
    /**
     * Shows a notice.
     *
     * @param input What to show.
     * @returns The new notice's ID.
     */
    show(input) {
      const message = input.message.trim()
      if (message === '') throw new RangeError('A notice needs a message')
      if (
        input.timeoutMs !== undefined &&
        (!Number.isFinite(input.timeoutMs) || input.timeoutMs < 0)
      ) {
        throw new RangeError(
          `timeoutMs must be a number of at least 0, received ${input.timeoutMs}`,
        )
      }

      const notice: Notice = {
        id: nextId++,
        kind: input.kind ?? 'info',
        message,
        action: input.action,
        timeoutMs: input.timeoutMs,
      }
      notices = [...notices, notice]
      while (notices.length > maxVisible) {
        const oldest = notices[0]
        if (oldest === undefined) break
        remove(oldest.id)
      }
      startTimer(notice)
      options.announce?.(
        message,
        notice.kind === 'error' || notice.kind === 'warning' ? 'assertive' : 'polite',
      )
      notify()
      return notice.id
    },

    /**
     * Removes a notice.
     *
     * @param id The notice's ID.
     */
    dismiss(id) {
      if (remove(id)) notify()
    },

    /**
     * Pauses a notice's timeout.
     *
     * @param id The notice's ID.
     */
    hold(id) {
      stopTimer(id)
    },

    /**
     * Restarts a paused notice's timeout.
     *
     * @param id The notice's ID.
     */
    release(id) {
      const notice = notices.find((candidate) => candidate.id === id)
      if (notice === undefined || handles.has(id)) return
      startTimer(notice)
    },

    /**
     * Removes a notice and runs its action.
     *
     * @param id The notice's ID.
     */
    runAction(id) {
      const notice = notices.find((candidate) => candidate.id === id)
      if (notice?.action === undefined) return
      if (remove(id)) notify()
      notice.action.run()
    },

    /**
     * Reads the notices being shown.
     *
     * @returns The notices, oldest first.
     */
    list() {
      return notices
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
}
