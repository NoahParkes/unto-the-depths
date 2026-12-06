import type { Dungeon } from '../schema/dungeon'
import type { Id } from '../schema/primitives'
import type { DungeonRecord, DungeonSummary } from './records'

/**
 * Why a store operation failed.
 *
 * - `not-found`: there is no dungeon with that ID.
 * - `already-exists`: a dungeon with that ID is already stored.
 * - `conflict`: the stored revision is not the one the save started from.
 * - `invalid`: the dungeon is not valid, or does not match the ID it is saved under.
 * - `trashed`: the dungeon is in the trash and must be restored before it can be saved.
 * - `not-trashed`: permanent removal is only allowed for dungeons that are in the trash.
 */
export type StoreErrorCode =
  'not-found' | 'already-exists' | 'conflict' | 'invalid' | 'trashed' | 'not-trashed'

/**
 * The error thrown by every failed store operation, so callers can react to the code.
 */
export class StoreError extends Error {
  /**
   * What went wrong.
   */
  readonly code: StoreErrorCode

  /**
   * For a conflict, the revision that is stored now, if the dungeon still exists.
   */
  readonly currentRevision: number | undefined

  /**
   * Creates an error.
   *
   * @param code What went wrong.
   * @param message An explanation fit to show the user.
   * @param currentRevision For a conflict, the revision that is stored now.
   */
  constructor(code: StoreErrorCode, message: string, currentRevision?: number) {
    super(message)
    this.name = 'StoreError'
    this.code = code
    this.currentRevision = currentRevision
  }
}

/**
 * Which dungeons a list shows: the ones in use, or the ones in the trash.
 */
export type ListScope = 'active' | 'trashed'

/**
 * Stores dungeons. Every operation can fail with a {@link StoreError}.
 */
export interface LibraryStore {
  /**
   * Lists dungeons without loading their documents, most recently updated first.
   *
   * @param scope Whether to list dungeons in use (the default) or in the trash.
   * @returns The summaries.
   */
  list(scope?: ListScope): Promise<DungeonSummary[]>

  /**
   * Loads a dungeon, including one in the trash.
   *
   * @param id The dungeon's ID.
   * @returns The stored record.
   */
  load(id: Id): Promise<DungeonRecord>

  /**
   * Stores a new dungeon at revision 1.
   *
   * @param dungeon A valid dungeon whose ID is not yet stored.
   * @returns The stored record.
   */
  create(dungeon: Dungeon): Promise<DungeonRecord>

  /**
   * Saves a new version of a dungeon.
   *
   * @param id The dungeon's ID, which must match the dungeon.
   * @param dungeon The new version, which must be valid.
   * @param baseRevision The revision the new version was made from.
   * @returns The stored record, with its revision increased by one.
   */
  save(id: Id, dungeon: Dungeon, baseRevision: number): Promise<DungeonRecord>

  /**
   * Moves a dungeon to the trash. Trashing a dungeon that is already there changes nothing.
   *
   * @param id The dungeon's ID.
   */
  trash(id: Id): Promise<void>

  /**
   * Takes a dungeon out of the trash. Restoring one that is not there changes nothing.
   *
   * @param id The dungeon's ID.
   */
  restore(id: Id): Promise<void>

  /**
   * Permanently deletes a dungeon that is in the trash.
   *
   * @param id The dungeon's ID.
   */
  remove(id: Id): Promise<void>
}
