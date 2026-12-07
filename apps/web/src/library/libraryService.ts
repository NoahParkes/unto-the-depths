import {
  StoreError,
  cloneWithNewIds,
  createDungeon,
  updateDungeon,
  type Dungeon,
  type DungeonSummary,
  type Id,
  type IdGenerator,
  type LibraryStore,
} from '@utd/core'
import type { NoticeStore } from '../announce/notices.ts'
import { UNTITLED_DUNGEON, copyTitle, dungeonLabel } from './labels.ts'

/**
 * How long a confirmation notice stays, in milliseconds.
 */
const CONFIRMATION_MS = 8000

/**
 * How long the notice offering to undo a move to the trash stays, in milliseconds. It is longer
 * because it carries an action, and the dungeon can still be restored from the trash afterwards.
 */
const UNDO_MS = 10_000

/**
 * Whether the library has been read yet.
 *
 * - `loading`: the first read has not finished.
 * - `ready`: the lists are up to date.
 * - `failed`: the last read failed. The lists are the last ones that were read, if any.
 */
export type LibraryStatus = 'loading' | 'ready' | 'failed'

/**
 * What the library page shows.
 *
 * @argument status Whether the lists have been read.
 * @argument active The dungeons in use, most recently updated first.
 * @argument trashed The dungeons in the trash, most recently updated first.
 * @argument failure Why the last read failed, or undefined if it did not.
 */
export interface LibraryState {
  readonly status: LibraryStatus
  readonly active: readonly DungeonSummary[]
  readonly trashed: readonly DungeonSummary[]
  readonly failure: string | undefined
}

/**
 * What the service depends on.
 *
 * @argument store Where dungeons are kept.
 * @argument newId Produces the IDs of new dungeons and everything in them.
 * @argument notices Where outcomes and failures are reported to the person.
 */
export interface LibraryServiceOptions {
  readonly store: LibraryStore
  readonly newId: IdGenerator
  readonly notices: Pick<NoticeStore, 'show'>
}

/**
 * How to add a dungeon that came from outside the library.
 *
 * @argument keepIdIfFree Keep the dungeon's own ID when no dungeon has it yet, which is what a restore wants. When it is taken, or this is false, the dungeon is copied with new IDs throughout.
 * @argument markAsCopy Add ` (copy)` to the title when the dungeon had to be copied with new IDs.
 */
export interface AddDungeonOptions {
  readonly keepIdIfFree: boolean
  readonly markAsCopy: boolean
}

/**
 * The actions of the library page. None of them throws: a failure is reported in a notice and the
 * lists are read again, so what is shown always matches what is stored.
 */
export interface LibraryService {
  /**
   * Reads the current state.
   *
   * @returns The state. The same object is returned until something changes.
   */
  state(): LibraryState

  /**
   * Asks to be told whenever the state changes.
   *
   * @param listener Called after each change.
   * @returns A function that stops the notifications.
   */
  subscribe(listener: () => void): () => void

  /**
   * Reads both lists from storage. If a newer read starts before this one finishes, this one's
   * result is dropped.
   *
   * @returns A promise that resolves when the read has finished.
   */
  refresh(): Promise<void>

  /**
   * Creates a new, empty dungeon.
   *
   * @returns The new dungeon's ID, or undefined if it could not be created.
   */
  create(): Promise<Id | undefined>

  /**
   * Changes a dungeon's title. Nothing is saved if the title is unchanged.
   *
   * @param id The dungeon's ID.
   * @param title The new title. Spaces at either end are removed, and it may be empty.
   * @returns True if the dungeon now has that title.
   */
  rename(id: Id, title: string): Promise<boolean>

  /**
   * Makes a copy of a dungeon, with new IDs throughout and a title ending in ` (copy)`.
   *
   * @param id The dungeon's ID.
   * @returns The copy's ID, or undefined if it could not be made.
   */
  duplicate(id: Id): Promise<Id | undefined>

  /**
   * Adds a dungeon that came from outside, such as an example or a backup file. A dungeon that is
   * not valid is refused, reported in a notice, and not added.
   *
   * @param dungeon The dungeon to add.
   * @param options How to add it.
   * @returns The new dungeon's ID, or undefined if it could not be added.
   */
  addDungeon(dungeon: Dungeon, options: AddDungeonOptions): Promise<Id | undefined>

  /**
   * Moves a dungeon to the trash, and offers to undo that.
   *
   * @param id The dungeon's ID.
   * @returns True if the dungeon is now in the trash.
   */
  trash(id: Id): Promise<boolean>

  /**
   * Takes a dungeon out of the trash.
   *
   * @param id The dungeon's ID.
   * @returns True if the dungeon is now out of the trash.
   */
  restore(id: Id): Promise<boolean>

  /**
   * Permanently deletes a dungeon that is in the trash.
   *
   * @param id The dungeon's ID.
   * @returns True if the dungeon was deleted.
   */
  removeForever(id: Id): Promise<boolean>

  /**
   * Waits until every action that is in progress has finished, including ones started from a notice.
   *
   * @returns A promise that resolves when nothing is in progress.
   */
  whenIdle(): Promise<void>
}

/**
 * Turns anything that was thrown into a sentence to show the person.
 *
 * @param error The thrown value.
 * @returns The error's own message when it has one, otherwise a general sentence.
 */
function describeError(error: unknown): string {
  if (error instanceof StoreError) return error.message
  if (error instanceof Error && error.message !== '') return error.message
  return 'Something went wrong.'
}

/**
 * Creates the service behind the library page. It starts in the `loading` state and does not read
 * anything until {@link LibraryService.refresh} is called.
 *
 * @param options What the service depends on.
 * @returns The service.
 */
export function createLibraryService(options: LibraryServiceOptions): LibraryService {
  const { store, newId, notices } = options
  const listeners = new Set<() => void>()
  const pending = new Set<Promise<unknown>>()
  let state: LibraryState = { status: 'loading', active: [], trashed: [], failure: undefined }
  let generation = 0

  /**
   * Makes a new state current and tells listeners.
   *
   * @param next The new state.
   */
  function setState(next: LibraryState): void {
    state = next
    for (const listener of [...listeners]) listener()
  }

  /**
   * Records that an action is in progress until it settles.
   *
   * @param work The action.
   * @returns The same promise.
   */
  function track<T>(work: Promise<T>): Promise<T> {
    pending.add(work)
    const forget = (): void => {
      pending.delete(work)
    }
    work.then(forget, forget)
    return work
  }

  /**
   * Finds the name to use for a dungeon in messages, from the lists as last read.
   *
   * @param id The dungeon's ID.
   * @returns The dungeon's name, or the untitled name if it is not listed.
   */
  function labelFor(id: Id): string {
    const found = [...state.active, ...state.trashed].find((summary) => summary.id === id)
    return found === undefined ? UNTITLED_DUNGEON : dungeonLabel(found)
  }

  /**
   * Reads both lists, unless a newer read starts first.
   *
   * @returns A promise that resolves when the read has finished or been dropped.
   */
  async function load(): Promise<void> {
    const mine = ++generation
    try {
      const [active, trashed] = await Promise.all([store.list('active'), store.list('trashed')])
      if (mine !== generation) return
      setState({ status: 'ready', active, trashed, failure: undefined })
    } catch (error) {
      if (mine !== generation) return
      setState({ ...state, status: 'failed', failure: describeError(error) })
    }
  }

  /**
   * Runs an action. If it throws, reports that in a notice and reads the lists again.
   *
   * @param failure The start of the message to show if the action fails.
   * @param work The action.
   * @returns What the action returned, or undefined if it failed.
   */
  async function attempt<T>(failure: string, work: () => Promise<T>): Promise<T | undefined> {
    try {
      return await work()
    } catch (error) {
      notices.show({ kind: 'error', message: `${failure} ${describeError(error)}` })
      await load()
      return undefined
    }
  }

  /**
   * Creates a dungeon.
   *
   * @returns The new dungeon's ID, or undefined if it could not be created.
   */
  async function create(): Promise<Id | undefined> {
    const id = await attempt('Could not create the dungeon.', async () => {
      const dungeon = createDungeon({ newId })
      await store.create(dungeon)
      return dungeon.id
    })
    if (id !== undefined) await load()
    return id
  }

  /**
   * Changes a dungeon's title.
   *
   * @param id The dungeon's ID.
   * @param title The new title.
   * @returns True if the dungeon now has that title.
   */
  async function rename(id: Id, title: string): Promise<boolean> {
    const outcome = await attempt('Could not rename the dungeon.', async () => {
      const record = await store.load(id)
      const updated = updateDungeon(record.dungeon, { title: title.trim() })
      if (updated === record.dungeon) return { changed: false, label: dungeonLabel(updated) }
      await store.save(id, updated, record.revision)
      return { changed: true, label: dungeonLabel(updated) }
    })
    if (outcome === undefined) return false
    await load()
    if (outcome.changed) {
      notices.show({
        kind: 'success',
        message: `Renamed to "${outcome.label}".`,
        timeoutMs: CONFIRMATION_MS,
      })
    }
    return true
  }

  /**
   * Makes a copy of a dungeon.
   *
   * @param id The dungeon's ID.
   * @returns The copy's ID, or undefined if it could not be made.
   */
  async function duplicate(id: Id): Promise<Id | undefined> {
    const outcome = await attempt('Could not duplicate the dungeon.', async () => {
      const record = await store.load(id)
      const clone = cloneWithNewIds(record.dungeon, newId)
      let copy = clone
      try {
        copy = updateDungeon(clone, { title: copyTitle(record.dungeon.title) })
      } catch (error) {
        if (!(error instanceof RangeError)) throw error
      }
      await store.create(copy)
      return { id: copy.id, label: dungeonLabel(record.dungeon) }
    })
    if (outcome === undefined) return undefined
    await load()
    notices.show({
      kind: 'success',
      message: `Duplicated "${outcome.label}".`,
      timeoutMs: CONFIRMATION_MS,
    })
    return outcome.id
  }

  /**
   * Adds a dungeon that came from outside.
   *
   * @param dungeon The dungeon to add.
   * @param options How to add it.
   * @returns The new dungeon's ID, or undefined if it could not be added.
   */
  async function addDungeon(dungeon: Dungeon, options: AddDungeonOptions): Promise<Id | undefined> {
    const id = await attempt('Could not add the dungeon.', async () => {
      if (options.keepIdIfFree) {
        try {
          await store.create(dungeon)
          return dungeon.id
        } catch (error) {
          if (!(error instanceof StoreError && error.code === 'already-exists')) throw error
        }
      }
      let copy = cloneWithNewIds(dungeon, newId)
      if (options.markAsCopy) {
        try {
          copy = updateDungeon(copy, { title: copyTitle(dungeon.title) })
        } catch (error) {
          if (!(error instanceof RangeError)) throw error
        }
      }
      await store.create(copy)
      return copy.id
    })
    if (id !== undefined) await load()
    return id
  }

  /**
   * Takes a dungeon out of the trash.
   *
   * @param id The dungeon's ID.
   * @returns True if the dungeon is now out of the trash.
   */
  async function restore(id: Id): Promise<boolean> {
    const label = labelFor(id)
    const done = await attempt(`Could not restore "${label}".`, async () => {
      await store.restore(id)
      return true
    })
    if (done !== true) return false
    await load()
    notices.show({ kind: 'success', message: `Restored "${label}".`, timeoutMs: CONFIRMATION_MS })
    return true
  }

  /**
   * Moves a dungeon to the trash, and offers to undo that.
   *
   * @param id The dungeon's ID.
   * @returns True if the dungeon is now in the trash.
   */
  async function trash(id: Id): Promise<boolean> {
    const label = labelFor(id)
    const done = await attempt(`Could not move "${label}" to the trash.`, async () => {
      await store.trash(id)
      return true
    })
    if (done !== true) return false
    await load()
    notices.show({
      kind: 'info',
      message: `Moved "${label}" to the trash.`,
      timeoutMs: UNDO_MS,
      action: {
        label: 'Undo',
        run: () => {
          void track(restore(id))
        },
      },
    })
    return true
  }

  /**
   * Permanently deletes a dungeon that is in the trash.
   *
   * @param id The dungeon's ID.
   * @returns True if the dungeon was deleted.
   */
  async function removeForever(id: Id): Promise<boolean> {
    const label = labelFor(id)
    const done = await attempt(`Could not delete "${label}".`, async () => {
      await store.remove(id)
      return true
    })
    if (done !== true) return false
    await load()
    notices.show({
      kind: 'info',
      message: `Deleted "${label}" permanently.`,
      timeoutMs: CONFIRMATION_MS,
    })
    return true
  }

  return {
    /**
     * Reads the current state.
     *
     * @returns The state.
     */
    state() {
      return state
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

    refresh: () => track(load()),
    create: () => track(create()),
    rename: (id, title) => track(rename(id, title)),
    duplicate: (id) => track(duplicate(id)),
    addDungeon: (dungeon, options) => track(addDungeon(dungeon, options)),
    trash: (id) => track(trash(id)),
    restore: (id) => track(restore(id)),
    removeForever: (id) => track(removeForever(id)),

    /**
     * Waits until every action in progress has finished.
     *
     * @returns A promise that resolves when nothing is in progress.
     */
    async whenIdle() {
      while (pending.size > 0) await Promise.all([...pending])
    },
  }
}
