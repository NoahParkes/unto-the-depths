import type { Dungeon } from '../schema/dungeon'
import type { Id } from '../schema/primitives'
import type { DungeonRecord } from './records'
import { StoreError, type LibraryStore } from './store'
import type { TimerPort } from './timers'

/**
 * How long, in milliseconds, to wait after the last edit before saving.
 */
export const DEFAULT_DEBOUNCE_MS = 800

/**
 * The longest, in milliseconds, an unsaved change waits before a save starts, however much editing continues.
 */
export const DEFAULT_MAX_WAIT_MS = 5000

/**
 * How long, in milliseconds, to wait before the first automatic retry after an unexpected failure.
 * Each further failure doubles the wait, up to {@link MAX_RETRY_MS}.
 */
export const DEFAULT_RETRY_MS = 2000

/**
 * The longest, in milliseconds, to wait between automatic retries.
 */
export const MAX_RETRY_MS = 60_000

/**
 * Where saving stands, for the save indicator. Every status carries the revision last known to be stored.
 *
 * - `saved`: everything is stored.
 * - `pending`: there are changes waiting for their save to start.
 * - `saving`: a save is in progress.
 * - `conflict`: the stored dungeon was changed somewhere else, so autosaving has stopped until the
 *   conflict is resolved. `currentRevision` is the stored revision, when known.
 * - `error`: saving failed. When `retryable` is true, another attempt is already scheduled.
 */
export type SaveStatus =
  | { readonly kind: 'saved'; readonly revision: number }
  | { readonly kind: 'pending'; readonly revision: number }
  | { readonly kind: 'saving'; readonly revision: number }
  | {
      readonly kind: 'conflict'
      readonly revision: number
      readonly currentRevision: number | undefined
    }
  | {
      readonly kind: 'error'
      readonly revision: number
      readonly message: string
      readonly retryable: boolean
    }

/**
 * Choices for an autosave scheduler.
 *
 * @argument store Where dungeons are saved.
 * @argument id The ID of the dungeon being edited.
 * @argument record The stored record the editing started from, which sets the starting revision.
 * @argument timers The timer functions to use.
 * @argument now Reads the current time in milliseconds, on the same timeline as the timers.
 * @argument debounceMs How long to wait after the last edit. Defaults to {@link DEFAULT_DEBOUNCE_MS}.
 * @argument maxWaitMs The longest an unsaved change waits. Defaults to {@link DEFAULT_MAX_WAIT_MS}.
 * @argument retryMs The wait before the first automatic retry. Defaults to {@link DEFAULT_RETRY_MS}.
 * @argument onStatus Called whenever the status changes, never after the scheduler is disposed.
 */
export interface AutosaveOptions {
  readonly store: LibraryStore
  readonly id: Id
  readonly record: DungeonRecord
  readonly timers: TimerPort
  readonly now: () => number
  readonly debounceMs?: number | undefined
  readonly maxWaitMs?: number | undefined
  readonly retryMs?: number | undefined
  readonly onStatus?: ((status: SaveStatus) => void) | undefined
}

/**
 * Saves a dungeon automatically as it is edited. Dungeons are compared by identity, so the commands'
 * habit of returning the very same object when nothing changed means no needless saves.
 */
export interface Autosave {
  /**
   * Tells the scheduler about the latest state of the dungeon. Call it after every edit, including
   * undo and redo. A save starts after the debounce time, or the maximum wait, whichever comes first.
   *
   * @param dungeon The dungeon as it is now.
   */
  schedule(dungeon: Dungeon): void

  /**
   * Saves any unsaved changes now, waiting for a save already in progress first. It resolves when
   * saving is settled, which includes when it is stopped by a conflict or an error, so check the
   * status afterwards. Use it when the page is hidden or the user navigates away.
   *
   * @returns A promise that resolves when there is nothing more to do.
   */
  flush(): Promise<void>

  /**
   * Tries again right away after an error. It does nothing during a conflict, which needs a choice
   * between {@link keepMine} and {@link acceptStored}.
   *
   * @returns A promise that resolves when saving is settled.
   */
  retry(): Promise<void>

  /**
   * Resolves a conflict by saving the latest unsaved changes on top of the version that is stored now.
   *
   * @returns A promise that resolves when saving is settled. It does nothing when there is no conflict.
   */
  keepMine(): Promise<void>

  /**
   * Resolves a conflict, or reloads, by adopting a stored record as the new starting point. Unsaved
   * changes are discarded, and a save that is still in progress is ignored when it finishes.
   *
   * @param record The record to adopt, usually just loaded from the store.
   */
  acceptStored(record: DungeonRecord): void

  /**
   * Reports where saving stands.
   *
   * @returns The current status.
   */
  status(): SaveStatus

  /**
   * Stops the scheduler: timers are cancelled, later calls are ignored and no more status changes
   * are reported. Unsaved changes are not saved, so call {@link flush} first if they matter.
   */
  dispose(): void
}

/**
 * Throws unless a duration is a finite number of at least 0.
 *
 * @param name The option's name, used in the error message.
 * @param value The value to check.
 * @throws {RangeError} If the value is not a finite number of at least 0.
 */
function assertDuration(name: string, value: number): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(`${name} must be a number of at least 0, received ${value}`)
  }
}

/**
 * Describes an unexpected failure for the user.
 *
 * @param error Whatever was thrown.
 * @returns A short message.
 */
function describeFailure(error: unknown): string {
  const reason = error instanceof Error ? error.message : String(error)
  return `Saving failed: ${reason}`
}

/**
 * Creates a scheduler that saves a dungeon automatically.
 *
 * @param options What to save to and how to behave.
 * @returns The scheduler.
 * @throws {RangeError} If a duration option is not a finite number of at least 0.
 */
export function createAutosave(options: AutosaveOptions): Autosave {
  const { store, id, timers, now } = options
  const debounceMs = options.debounceMs ?? DEFAULT_DEBOUNCE_MS
  const maxWaitMs = options.maxWaitMs ?? DEFAULT_MAX_WAIT_MS
  const retryMs = options.retryMs ?? DEFAULT_RETRY_MS
  assertDuration('debounceMs', debounceMs)
  assertDuration('maxWaitMs', maxWaitMs)
  assertDuration('retryMs', retryMs)

  let saved = options.record.dungeon
  let revision = options.record.revision
  let inFlight: Dungeon | undefined
  let inFlightPromise: Promise<boolean> | undefined
  let pending: Dungeon | undefined
  let pendingSince: number | undefined
  let timer: { readonly handle: unknown } | undefined
  let conflict: { readonly currentRevision: number | undefined } | undefined
  let failure: { readonly message: string; readonly retryable: boolean } | undefined
  let failures = 0
  let epoch = 0
  let disposed = false
  let current: SaveStatus = { kind: 'saved', revision }

  /**
   * Works out the status from the scheduler's state.
   *
   * @returns The status.
   */
  function computeStatus(): SaveStatus {
    if (conflict !== undefined) {
      return { kind: 'conflict', revision, currentRevision: conflict.currentRevision }
    }
    if (failure !== undefined) {
      return { kind: 'error', revision, message: failure.message, retryable: failure.retryable }
    }
    if (inFlight !== undefined) return { kind: 'saving', revision }
    if (pending !== undefined) return { kind: 'pending', revision }
    return { kind: 'saved', revision }
  }

  /**
   * Reports the status if it has changed since it was last reported.
   */
  function publish(): void {
    const next = computeStatus()
    if (JSON.stringify(next) === JSON.stringify(current)) return
    current = next
    if (!disposed) options.onStatus?.(next)
  }

  /**
   * Cancels the waiting timer, if there is one.
   */
  function clearTimer(): void {
    if (timer === undefined) return
    timers.clear(timer.handle)
    timer = undefined
  }

  /**
   * Starts the timer that begins the next save, replacing any waiting one.
   *
   * @param delayMs How long to wait.
   */
  function armTimer(delayMs: number): void {
    clearTimer()
    timer = {
      handle: timers.set(() => {
        timer = undefined
        void runSave()
      }, delayMs),
    }
  }

  /**
   * Works out how long to wait before saving the pending change: the debounce time, shortened so the
   * change never waits longer than the maximum wait in total.
   *
   * @returns The wait in milliseconds.
   */
  function delayBeforeSave(): number {
    const waited = pendingSince === undefined ? 0 : now() - pendingSince
    return Math.max(0, Math.min(debounceMs, maxWaitMs - waited))
  }

  /**
   * Works out how long to wait before retrying after the latest unexpected failure, doubling with each one.
   *
   * @returns The wait in milliseconds.
   */
  function backoffDelay(): number {
    return Math.min(retryMs * 2 ** (failures - 1), MAX_RETRY_MS)
  }

  /**
   * Tells whether saving is stopped until someone acts: during a conflict, or after a failure that
   * would only fail the same way again.
   *
   * @returns True if no save should be started.
   */
  function isBlocked(): boolean {
    return conflict !== undefined || (failure !== undefined && !failure.retryable)
  }

  /**
   * Records a finished save.
   *
   * @param dungeon The dungeon that was saved.
   * @param record The record the store returned.
   */
  function onSaved(dungeon: Dungeon, record: DungeonRecord): void {
    inFlight = undefined
    inFlightPromise = undefined
    saved = dungeon
    revision = record.revision
    failures = 0
    if (pending !== undefined) armTimer(delayBeforeSave())
    publish()
  }

  /**
   * Records a failed save, keeping the unsaved change so it is not lost.
   *
   * @param dungeon The dungeon that could not be saved.
   * @param error What went wrong.
   */
  function onFailed(dungeon: Dungeon, error: unknown): void {
    inFlight = undefined
    inFlightPromise = undefined
    pending = pending ?? dungeon
    pendingSince = pendingSince ?? now()

    if (error instanceof StoreError && error.code === 'conflict') {
      conflict = { currentRevision: error.currentRevision }
    } else if (error instanceof StoreError) {
      failure = { message: error.message, retryable: false }
    } else {
      failures += 1
      failure = { message: describeFailure(error), retryable: true }
      armTimer(backoffDelay())
    }
    publish()
  }

  /**
   * Starts saving the pending change, or joins the save that is already in progress.
   *
   * @returns A promise for whether the save succeeded. It is true when there was nothing to save.
   */
  function runSave(): Promise<boolean> {
    if (inFlightPromise !== undefined) return inFlightPromise
    const dungeon = pending
    if (dungeon === undefined || disposed || isBlocked()) return Promise.resolve(true)

    clearTimer()
    const startedAt = epoch
    inFlight = dungeon
    pending = undefined
    pendingSince = undefined
    failure = undefined
    publish()

    const attempt = store.save(id, dungeon, revision).then(
      (record) => {
        if (epoch === startedAt) onSaved(dungeon, record)
        return true
      },
      (error: unknown) => {
        if (epoch === startedAt) onFailed(dungeon, error)
        return false
      },
    )
    inFlightPromise = attempt
    return attempt
  }

  /**
   * Notes the latest state of the dungeon and arranges for it to be saved.
   *
   * @param dungeon The dungeon as it is now.
   */
  function schedule(dungeon: Dungeon): void {
    if (disposed) return

    if (dungeon === (inFlight ?? saved)) {
      pending = undefined
      pendingSince = undefined
      clearTimer()
      if (inFlight === undefined) {
        failure = undefined
        failures = 0
      }
      publish()
      return
    }
    if (dungeon === pending) return

    pending = dungeon
    pendingSince = pendingSince ?? now()
    if (!isBlocked() && failure === undefined && inFlight === undefined) {
      armTimer(delayBeforeSave())
    }
    publish()
  }

  /**
   * Saves any unsaved changes now.
   *
   * @returns A promise that resolves when saving is settled.
   */
  async function flush(): Promise<void> {
    clearTimer()
    if (inFlightPromise !== undefined) await inFlightPromise
    while (pending !== undefined && !isBlocked() && !disposed) {
      if (!(await runSave())) break
    }
  }

  /**
   * Tries again after an error.
   *
   * @returns A promise that resolves when saving is settled.
   */
  function retry(): Promise<void> {
    if (conflict !== undefined) return Promise.resolve()
    failure = undefined
    failures = 0
    publish()
    return flush()
  }

  /**
   * Resolves a conflict in favour of the unsaved changes.
   *
   * @returns A promise that resolves when saving is settled.
   */
  function keepMine(): Promise<void> {
    if (conflict === undefined) return Promise.resolve()
    revision = conflict.currentRevision ?? revision
    conflict = undefined
    failure = undefined
    failures = 0
    publish()
    return flush()
  }

  /**
   * Adopts a stored record as the new starting point.
   *
   * @param record The record to adopt.
   */
  function acceptStored(record: DungeonRecord): void {
    epoch += 1
    clearTimer()
    saved = record.dungeon
    revision = record.revision
    inFlight = undefined
    inFlightPromise = undefined
    pending = undefined
    pendingSince = undefined
    conflict = undefined
    failure = undefined
    failures = 0
    publish()
  }

  /**
   * Reports where saving stands.
   *
   * @returns The current status.
   */
  function status(): SaveStatus {
    return current
  }

  /**
   * Stops the scheduler.
   */
  function dispose(): void {
    disposed = true
    clearTimer()
  }

  return { schedule, flush, retry, keepMine, acceptStored, status, dispose }
}
