import {
  addRoomInDirection,
  canRedo,
  canUndo,
  createAutosave,
  createHistory,
  currentState,
  deleteRoom,
  findUnreachableRoomIds,
  getEntranceId,
  getOwn,
  getRoomNumber,
  recordEdit,
  redoEdit,
  redoLabel,
  requireRoom,
  setRoomNumber,
  undoEdit,
  undoLabel,
  type AddRoomOutcome,
  type DeleteRoomOutcome,
  type Direction,
  type Dungeon,
  type DungeonRecord,
  type History,
  type Id,
  type IdGenerator,
  type LibraryStore,
  type SaveStatus,
  type SetRoomNumberOutcome,
  type TimerPort,
} from '@utd/core'
import type { Politeness } from '../announce/announcer.ts'
import type { NoticeInput } from '../announce/notices.ts'
import { describeError } from '../library/errors.ts'
import { DIRECTION_NAMES, connectionInDirection, roomTitle } from './roomDescriptions.ts'

/**
 * How long, in milliseconds, the notice about a deleted room stays.
 */
const DELETE_NOTICE_MS = 10_000

/**
 * What the editor shows.
 *
 * @argument dungeon The dungeon as it is now, including edits that are not yet saved.
 * @argument selectedRoomId The selected room, which always exists in the dungeon.
 * @argument unreachableRoomIds The rooms that cannot be reached from the entrance.
 * @argument canUndo Whether there is an edit to undo.
 * @argument canRedo Whether there is an edit to redo.
 * @argument undoLabel What undoing would reverse, such as `Add room`, if known.
 * @argument redoLabel What redoing would apply again, if known.
 * @argument save Where saving stands.
 */
export interface EditorState {
  readonly dungeon: Dungeon
  readonly selectedRoomId: Id
  readonly unreachableRoomIds: ReadonlySet<Id>
  readonly canUndo: boolean
  readonly canRedo: boolean
  readonly undoLabel: string | undefined
  readonly redoLabel: string | undefined
  readonly save: SaveStatus
}

/**
 * What moving along a passageway did: `moved` to the room at the other end, or `none` because no
 * passageway leaves that way.
 */
export type MoveResult = { readonly kind: 'moved'; readonly roomId: Id } | { readonly kind: 'none' }

/**
 * What the session depends on.
 *
 * @argument store Where the dungeon is saved.
 * @argument record The stored record that editing starts from.
 * @argument newId Produces the IDs of new rooms and passageways.
 * @argument timers The timer functions, used by autosave.
 * @argument now Reads the current time in milliseconds.
 * @argument initialRoomId The room to select first. The entrance is used if it does not exist.
 * @argument announce Says something to screen reader users.
 * @argument notify Shows a notice with an action. When it is missing, those messages are announced instead.
 */
export interface EditorSessionOptions {
  readonly store: LibraryStore
  readonly record: DungeonRecord
  readonly newId: IdGenerator
  readonly timers: TimerPort
  readonly now: () => number
  readonly initialRoomId?: Id | undefined
  readonly announce: (message: string, politeness?: Politeness) => void
  readonly notify?: ((notice: NoticeInput) => void) | undefined
}

/**
 * Choices for one edit.
 *
 * @argument coalesceKey Marks the kind of edit. Consecutive edits with the same key, close in time,
 * become one undo step, which is how a run of typing counts as one change.
 * @argument announce Something to say to screen reader users after the edit.
 */
export interface EditOptions {
  readonly coalesceKey?: string | undefined
  readonly announce?: string | undefined
}

/**
 * One dungeon being edited: its history, its selection and its saving. It holds no interface code,
 * so everything the editor does can be tested without a browser.
 */
export interface EditorSession {
  /**
   * Reads what the editor shows. The same object is returned until something changes.
   *
   * @returns The state.
   */
  state(): EditorState

  /**
   * Asks to be told whenever the state changes.
   *
   * @param listener Called after each change.
   * @returns A function that stops the notifications.
   */
  subscribe(listener: () => void): () => void

  /**
   * Selects a room. Nothing happens for a room that does not exist.
   *
   * @param roomId The room.
   */
  select(roomId: Id): void

  /**
   * Selects the entrance room.
   */
  selectEntrance(): void

  /**
   * Selects the room at the other end of the passageway leaving the selected room in a direction,
   * or says there is none.
   *
   * @param direction The direction.
   * @returns What happened.
   */
  move(direction: Direction): MoveResult

  /**
   * Adds a room next to the selected one, or connects to the room already there, and selects the
   * result. Says what happened.
   *
   * @param direction The direction.
   * @returns What the command did.
   */
  addRoom(direction: Direction): AddRoomOutcome

  /**
   * Deletes the selected room with its passageways, unless it is the only room. A notice offers to
   * undo it, and warns if rooms can no longer be reached or the entrance changed.
   *
   * @returns What the command did.
   */
  deleteSelectedRoom(): DeleteRoomOutcome

  /**
   * Changes the selected room's dungeon with a command, recording one undo step. A change that does
   * nothing is not recorded, and a change the command refuses is announced and dropped.
   *
   * @param label A short description, such as `Edit room title`, used for undo and redo.
   * @param apply Runs the command on the dungeon and the selected room's ID, and returns the result.
   * @param options Choices for the edit.
   * @returns True if the dungeon changed.
   */
  edit(
    label: string,
    apply: (dungeon: Dungeon, roomId: Id) => Dungeon,
    options?: EditOptions,
  ): boolean

  /**
   * Gives the selected room a number, swapping with the room that has it. Says what happened, and
   * offers to undo when the entrance changes.
   *
   * @param requested The number asked for.
   * @returns What the command did.
   */
  setRoomNumber(requested: number): SetRoomNumberOutcome

  /**
   * Undoes the latest edit, and says what it was.
   */
  undo(): void

  /**
   * Redoes the edit that was undone, and says what it was.
   */
  redo(): void

  /**
   * Saves any unsaved changes now.
   *
   * @returns A promise that resolves when saving is settled.
   */
  flush(): Promise<void>

  /**
   * Tries again after a failed save.
   *
   * @returns A promise that resolves when saving is settled.
   */
  retry(): Promise<void>

  /**
   * Resolves a conflict by saving this version over the stored one.
   *
   * @returns A promise that resolves when saving is settled.
   */
  keepMine(): Promise<void>

  /**
   * Resolves a conflict, or reloads, by loading the stored version. Unsaved changes and the undo
   * history are discarded.
   *
   * @returns A promise that resolves when the stored version has been loaded.
   */
  reloadStored(): Promise<void>

  /**
   * Stops the session. Later calls change nothing that anyone is told about. Call {@link flush} first
   * if unsaved changes matter.
   */
  dispose(): void
}

/**
 * Creates an editing session.
 *
 * @param options What the session depends on.
 * @returns The session.
 */
export function createEditorSession(options: EditorSessionOptions): EditorSession {
  const { store, newId, announce } = options
  const dungeonId = options.record.dungeon.id
  const listeners = new Set<() => void>()
  let disposed = false
  let history: History<Dungeon> = createHistory(options.record.dungeon)
  let save: SaveStatus = { kind: 'saved', revision: options.record.revision }
  let selected: Id = ensureSelection(options.record.dungeon, options.initialRoomId)
  let reachabilityOf: Dungeon | undefined
  let unreachable: ReadonlySet<Id> = new Set()
  let lastProblem: SaveStatus['kind'] | undefined

  /**
   * Gives a room that exists, preferring the one asked for and falling back to the entrance.
   *
   * @param dungeon The dungeon.
   * @param preferred The room to prefer, if any.
   * @returns The room's ID.
   */
  function ensureSelection(dungeon: Dungeon, preferred: Id | undefined): Id {
    if (preferred !== undefined && getOwn(dungeon.rooms, preferred) !== undefined) return preferred
    return getEntranceId(dungeon)
  }

  /**
   * Builds the state from the session's variables.
   *
   * @returns The state.
   */
  function buildState(): EditorState {
    const dungeon = currentState(history)
    if (dungeon !== reachabilityOf) {
      reachabilityOf = dungeon
      unreachable = new Set(findUnreachableRoomIds(dungeon))
    }
    return {
      dungeon,
      selectedRoomId: selected,
      unreachableRoomIds: unreachable,
      canUndo: canUndo(history),
      canRedo: canRedo(history),
      undoLabel: undoLabel(history),
      redoLabel: redoLabel(history),
      save,
    }
  }

  let state: EditorState = buildState()

  /**
   * Builds a new state and tells listeners.
   */
  function rebuild(): void {
    if (disposed) return
    state = buildState()
    for (const listener of [...listeners]) listener()
  }

  /**
   * Announces a save problem once, when it begins, so retries do not repeat it.
   *
   * @param status The new save status.
   */
  function reportSaveProblem(status: SaveStatus): void {
    if (status.kind === 'conflict' || status.kind === 'error') {
      if (lastProblem !== status.kind) {
        announce(
          status.kind === 'conflict'
            ? 'This dungeon was changed somewhere else. Choose which version to keep.'
            : status.message,
          'assertive',
        )
      }
      lastProblem = status.kind
    } else {
      lastProblem = undefined
    }
  }

  const autosave = createAutosave({
    store,
    id: dungeonId,
    record: options.record,
    timers: options.timers,
    now: options.now,
    onStatus: (status) => {
      save = status
      reportSaveProblem(status)
      rebuild()
    },
  })

  /**
   * Records an edit, selects a room and schedules saving.
   *
   * @param next The dungeon after the edit.
   * @param label A short description of the edit, used for undo and redo.
   * @param preferred The room to select afterwards, if it exists.
   * @param coalesceKey Merges this edit into the previous one when both have the same key.
   */
  function commit(next: Dungeon, label: string, preferred: Id, coalesceKey?: string): void {
    history = recordEdit(history, next, { label, at: options.now(), coalesceKey })
    selected = ensureSelection(next, preferred)
    autosave.schedule(next)
    rebuild()
  }

  /**
   * Updates the selection and saving after undo or redo.
   */
  function afterHistoryChange(): void {
    const dungeon = currentState(history)
    selected = ensureSelection(dungeon, selected)
    autosave.schedule(dungeon)
    rebuild()
  }

  /**
   * Selects a room that exists.
   *
   * @param roomId The room.
   */
  function select(roomId: Id): void {
    if (roomId === selected || getOwn(currentState(history).rooms, roomId) === undefined) return
    selected = roomId
    rebuild()
  }

  /**
   * Gives a room's number in the current dungeon.
   *
   * @param dungeon The dungeon.
   * @param roomId The room.
   * @returns The number.
   */
  function numberOf(dungeon: Dungeon, roomId: Id): number {
    return getRoomNumber(dungeon, roomId)
  }

  /**
   * Moves along a passageway.
   *
   * @param direction The direction.
   * @returns What happened.
   */
  function move(direction: Direction): MoveResult {
    const connection = connectionInDirection(currentState(history), selected, direction)
    if (connection === undefined) {
      announce(`No passage to the ${DIRECTION_NAMES[direction]}.`)
      return { kind: 'none' }
    }
    select(connection.roomId)
    return { kind: 'moved', roomId: connection.roomId }
  }

  /**
   * Adds a room, or connects to the one that is there.
   *
   * @param direction The direction.
   * @returns What the command did.
   */
  function addRoom(direction: Direction): AddRoomOutcome {
    const result = addRoomInDirection({ newId }, currentState(history), selected, direction)
    const outcome = result.outcome
    const name = DIRECTION_NAMES[direction]
    switch (outcome.kind) {
      case 'created':
        commit(result.dungeon, 'Add room', outcome.roomId)
        announce(`Added room ${numberOf(result.dungeon, outcome.roomId)} to the ${name}.`)
        break
      case 'connected':
        commit(result.dungeon, 'Connect rooms', outcome.roomId)
        announce(`Connected to room ${numberOf(result.dungeon, outcome.roomId)}, to the ${name}.`)
        break
      case 'exists':
        select(outcome.roomId)
        announce(
          `Already connected: room ${numberOf(result.dungeon, outcome.roomId)} is to the ${name}.`,
        )
        break
      case 'blocked':
        announce(`Cannot add a room to the ${name}: something is in the way.`)
        break
    }
    return outcome
  }

  /**
   * Undoes the latest edit.
   */
  function undo(): void {
    if (!canUndo(history)) {
      announce('Nothing to undo.')
      return
    }
    const label = undoLabel(history)
    history = undoEdit(history)
    afterHistoryChange()
    announce(label === undefined ? 'Undid the last change.' : `Undid: ${label}.`)
  }

  /**
   * Redoes the edit that was undone.
   */
  function redo(): void {
    if (!canRedo(history)) {
      announce('Nothing to redo.')
      return
    }
    const label = redoLabel(history)
    history = redoEdit(history)
    afterHistoryChange()
    announce(label === undefined ? 'Redid the change.' : `Redid: ${label}.`)
  }

  /**
   * Deletes the selected room.
   *
   * @returns What the command did.
   */
  function deleteSelectedRoom(): DeleteRoomOutcome {
    const before = currentState(history)
    const result = deleteRoom(before, selected)
    const outcome = result.outcome
    if (outcome.kind === 'rejected') {
      announce('A dungeon must keep at least one room.')
      return outcome
    }

    const parts = [
      `Deleted room ${outcome.previousNumber}, ${roomTitle(requireRoom(before, outcome.roomId))}.`,
    ]
    if (outcome.entranceChanged) {
      const entrance = requireRoom(result.dungeon, getEntranceId(result.dungeon))
      parts.push(`Room 1, ${roomTitle(entrance)}, is now the entrance.`)
    }
    const lost = outcome.unreachableRoomIds.length
    if (lost > 0) {
      parts.push(
        `${lost === 1 ? '1 room' : `${lost} rooms`} can no longer be reached from the entrance.`,
      )
    }
    commit(result.dungeon, 'Delete room', outcome.selectRoomId)

    const message = parts.join(' ')
    if (options.notify === undefined) {
      announce(message)
    } else {
      options.notify({
        kind: lost > 0 ? 'warning' : 'info',
        message,
        timeoutMs: DELETE_NOTICE_MS,
        action: { label: 'Undo', run: undo },
      })
    }
    return outcome
  }
  /**
   * Edits the selected room's dungeon with a command.
   *
   * @param label A short description of the edit.
   * @param apply Runs the command.
   * @param editOptions Choices for the edit.
   * @returns True if the dungeon changed.
   */
  function edit(
    label: string,
    apply: (dungeon: Dungeon, roomId: Id) => Dungeon,
    editOptions: EditOptions = {},
  ): boolean {
    const before = currentState(history)
    let next: Dungeon
    try {
      next = apply(before, selected)
    } catch (error) {
      if (!(error instanceof RangeError)) throw error
      announce(`That change could not be made. ${error.message}`, 'assertive')
      return false
    }
    if (next === before) return false
    commit(next, label, selected, editOptions.coalesceKey)
    if (editOptions.announce !== undefined) announce(editOptions.announce)
    return true
  }

  /**
   * Gives the selected room a number.
   *
   * @param requested The number asked for.
   * @returns What the command did.
   */
  function changeRoomNumber(requested: number): SetRoomNumberOutcome {
    const result = setRoomNumber(currentState(history), selected, requested)
    const outcome = result.outcome
    if (outcome.kind === 'rejected') {
      announce('A room number must be a whole number of at least 1.', 'assertive')
      return outcome
    }
    if (outcome.kind === 'unchanged') return outcome

    commit(result.dungeon, 'Change room number', selected)
    const count = result.dungeon.roomOrder.length
    const parts: string[] = []
    if (outcome.clamped)
      parts.push(`There are only ${count} rooms, so the number was set to ${outcome.number}.`)
    parts.push(
      `This room is now room ${outcome.number}. The room that was ${outcome.number} is now room ${outcome.previousNumber}.`,
    )
    if (outcome.entranceChanged) {
      const entrance = requireRoom(result.dungeon, getEntranceId(result.dungeon))
      parts.push(`Room 1, ${roomTitle(entrance)}, is now the entrance.`)
    }
    const message = parts.join(' ')
    if (outcome.entranceChanged && options.notify !== undefined) {
      options.notify({
        kind: 'info',
        message,
        timeoutMs: DELETE_NOTICE_MS,
        action: { label: 'Undo', run: undo },
      })
    } else {
      announce(message)
    }
    return outcome
  }

  /**
   * Loads the stored version and makes it the starting point.
   *
   * @returns A promise that resolves when it has been loaded or has failed.
   */
  async function reloadStored(): Promise<void> {
    try {
      const stored = await store.load(dungeonId)
      autosave.acceptStored(stored)
      history = createHistory(stored.dungeon)
      selected = ensureSelection(stored.dungeon, selected)
      rebuild()
      announce('Loaded the saved version.')
    } catch (error) {
      announce(`Could not load the saved version. ${describeError(error)}`, 'assertive')
    }
  }

  return {
    state: () => state,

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

    select,
    selectEntrance: () => select(getEntranceId(currentState(history))),
    move,
    addRoom,
    deleteSelectedRoom,
    edit,
    setRoomNumber: changeRoomNumber,
    undo,
    redo,
    flush: () => autosave.flush(),
    retry: () => autosave.retry(),
    keepMine: () => autosave.keepMine(),
    reloadStored,

    /**
     * Stops the session.
     */
    dispose() {
      disposed = true
      autosave.dispose()
      listeners.clear()
    },
  }
}
