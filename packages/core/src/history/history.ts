/**
 * The default number of undo steps kept.
 */
export const DEFAULT_HISTORY_LIMIT = 100

/**
 * How long, in milliseconds, an edit can follow the previous one and still be merged into the same
 * undo step, when both are marked as the same kind of edit.
 */
export const COALESCE_WINDOW_MS = 1000

/**
 * One state in a history, with a description of the edit that produced it.
 *
 * @argument state The state itself.
 * @argument label A short description of the edit that produced this state, or undefined for the starting state.
 */
export interface HistoryEntry<T> {
  readonly state: T
  readonly label: string | undefined
}

/**
 * The most recent edit, which can absorb the next edit if it is the same kind and close enough in time.
 *
 * @argument key Identifies the kind of edit, such as `room-title`.
 * @argument at When the edit happened, in milliseconds.
 */
export interface LastEdit {
  readonly key: string
  readonly at: number
}

/**
 * An immutable undo and redo history of states.
 *
 * @argument past The states before the present one, oldest first.
 * @argument present The current state.
 * @argument future The states that can be redone, nearest first.
 * @argument saved The state last saved, which is compared by identity to tell whether there are unsaved changes.
 * @argument limit The most undo steps kept. When it is exceeded, the oldest are dropped.
 * @argument lastEdit The most recent edit, when it can absorb the next one, or undefined.
 */
export interface History<T> {
  readonly past: readonly HistoryEntry<T>[]
  readonly present: HistoryEntry<T>
  readonly future: readonly HistoryEntry<T>[]
  readonly saved: T
  readonly limit: number
  readonly lastEdit: LastEdit | undefined
}

/**
 * Describes an edit being recorded.
 *
 * @argument label A short description of the edit, such as `Add room`, for announcing undo and redo.
 * @argument coalesceKey Marks the kind of edit. Consecutive edits with the same key, close in time, become one undo step.
 * @argument at When the edit happened in milliseconds, such as from `Date.now()`. Merging needs both this and a key.
 */
export interface EditOptions {
  readonly label?: string | undefined
  readonly coalesceKey?: string | undefined
  readonly at?: number | undefined
}

/**
 * Starts a history at a state, with nothing to undo or redo and no unsaved changes.
 *
 * @param initial The starting state.
 * @param limit The most undo steps to keep, a whole number of at least 1.
 * @returns A new history.
 * @throws {RangeError} If the limit is not a whole number of at least 1.
 */
export function createHistory<T>(initial: T, limit: number = DEFAULT_HISTORY_LIMIT): History<T> {
  if (!Number.isInteger(limit) || limit < 1) {
    throw new RangeError(`History limit must be a whole number of at least 1, received ${limit}`)
  }
  return {
    past: [],
    present: { state: initial, label: undefined },
    future: [],
    saved: initial,
    limit,
    lastEdit: undefined,
  }
}

/**
 * Returns the current state.
 *
 * @param history The history to read.
 * @returns The present state.
 */
export function currentState<T>(history: History<T>): T {
  return history.present.state
}

/**
 * Returns whether there is an edit to undo.
 *
 * @param history The history to read.
 * @returns True if an earlier state is available.
 */
export function canUndo<T>(history: History<T>): boolean {
  return history.past.length > 0
}

/**
 * Returns whether there is an edit to redo.
 *
 * @param history The history to read.
 * @returns True if a later state is available.
 */
export function canRedo<T>(history: History<T>): boolean {
  return history.future.length > 0
}

/**
 * Returns the label of the edit that undoing would reverse.
 *
 * @param history The history to read.
 * @returns The label, or undefined if there is nothing to undo or the edit had no label.
 */
export function undoLabel<T>(history: History<T>): string | undefined {
  return canUndo(history) ? history.present.label : undefined
}

/**
 * Returns the label of the edit that redoing would apply again.
 *
 * @param history The history to read.
 * @returns The label, or undefined if there is nothing to redo or the edit had no label.
 */
export function redoLabel<T>(history: History<T>): string | undefined {
  return history.future[0]?.label
}

/**
 * Returns whether a new edit should merge into the previous undo step: both must be the same kind
 * of edit, and the new one must follow within the merge window.
 *
 * @param previous The most recent edit, if it can still absorb another.
 * @param next The edit being recorded, if it is marked as mergeable.
 * @returns True if the edits should become one undo step.
 */
function canMerge(previous: LastEdit | undefined, next: LastEdit | undefined): boolean {
  if (previous === undefined || next === undefined || previous.key !== next.key) return false
  const elapsed = next.at - previous.at
  return elapsed >= 0 && elapsed <= COALESCE_WINDOW_MS
}

/**
 * Records a new state as the result of an edit. Anything that could have been redone is discarded.
 * When the state is the very same object as the present one, nothing is recorded and the original
 * history is returned. When the edit is the same kind as the previous one and close enough in time,
 * it replaces the present state and the two share one undo step.
 *
 * @param history The history to add to. It is not modified.
 * @param state The new state, which should share unchanged parts with the previous one.
 * @param options Describes the edit.
 * @returns The updated history, or the original when the state has not changed.
 */
export function recordEdit<T>(
  history: History<T>,
  state: T,
  options: EditOptions = {},
): History<T> {
  if (state === history.present.state) return history

  const entry: HistoryEntry<T> = { state, label: options.label }
  const edit: LastEdit | undefined =
    options.coalesceKey !== undefined && options.at !== undefined
      ? { key: options.coalesceKey, at: options.at }
      : undefined

  if (canMerge(history.lastEdit, edit)) {
    return { ...history, present: entry, future: [], lastEdit: edit }
  }
  const past = [...history.past, history.present].slice(-history.limit)
  return { ...history, past, present: entry, future: [], lastEdit: edit }
}

/**
 * Steps back to the previous state. The edit that was undone can be redone.
 *
 * @param history The history to step back in. It is not modified.
 * @returns The earlier history, or the original when there is nothing to undo.
 */
export function undoEdit<T>(history: History<T>): History<T> {
  const previous = history.past.at(-1)
  if (previous === undefined) return history
  return {
    ...history,
    past: history.past.slice(0, -1),
    present: previous,
    future: [history.present, ...history.future],
    lastEdit: undefined,
  }
}

/**
 * Steps forward to the state that was undone.
 *
 * @param history The history to step forward in. It is not modified.
 * @returns The later history, or the original when there is nothing to redo.
 */
export function redoEdit<T>(history: History<T>): History<T> {
  const [next, ...rest] = history.future
  if (next === undefined) return history
  return {
    ...history,
    past: [...history.past, history.present],
    present: next,
    future: rest,
    lastEdit: undefined,
  }
}

/**
 * Marks the present state as saved.
 *
 * @param history The history to update. It is not modified.
 * @returns The updated history, or the original when the present state is already the saved one.
 */
export function markSaved<T>(history: History<T>): History<T> {
  return history.saved === history.present.state
    ? history
    : { ...history, saved: history.present.state }
}

/**
 * Returns whether the present state differs from the saved one. The states are compared by identity,
 * so undoing back to the saved state counts as having no unsaved changes.
 *
 * @param history The history to read.
 * @returns True if there are unsaved changes.
 */
export function isDirty<T>(history: History<T>): boolean {
  return history.present.state !== history.saved
}
