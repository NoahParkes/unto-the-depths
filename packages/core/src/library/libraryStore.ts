import type { Dungeon } from '../schema/dungeon'
import type { Id } from '../schema/primitives'
import { validateDungeon } from '../validation/validate'
import type { LibraryBackend } from './backend'
import { sortSummaries, summariseRecord, type DungeonRecord, type DungeonSummary } from './records'
import { StoreError, type LibraryStore, type ListScope } from './store'

/**
 * Throws unless a dungeon passes validation. Warnings are allowed, so work in progress can be saved.
 *
 * @param dungeon The dungeon to check.
 * @throws {StoreError} With code `invalid` if validation finds any error.
 */
function assertStorable(dungeon: Dungeon): void {
  const result = validateDungeon(dungeon)
  if (result.ok) return
  const problems = result.issues.map((issue) => issue.message).join('; ')
  throw new StoreError('invalid', `The dungeon is not valid: ${problems}`)
}

/**
 * Creates a library store on top of a storage backend. All the rules live here: validation, revision
 * checks, the trash and the order of lists. The backend only reads and writes.
 *
 * @param backend Where dungeons are kept.
 * @param clock Reads the current time in milliseconds, so tests can control it.
 * @returns The store.
 */
export function createLibraryStore(backend: LibraryBackend, clock: () => number): LibraryStore {
  /**
   * Loads a record that must exist.
   *
   * @param id The dungeon's ID.
   * @returns The record.
   * @throws {StoreError} With code `not-found` if there is none.
   */
  async function requireRecord(id: Id): Promise<DungeonRecord> {
    const record = await backend.get(id)
    if (record === undefined) throw new StoreError('not-found', `There is no dungeon '${id}'.`)
    return record
  }

  /**
   * Replaces a record, if it has not changed since it was read.
   *
   * @param next The record to store.
   * @param expectedRevision The revision the record was read at.
   * @returns The stored record.
   * @throws {StoreError} With code `conflict` if the stored record changed in the meantime.
   */
  async function replaceRecord(
    next: DungeonRecord,
    expectedRevision: number,
  ): Promise<DungeonRecord> {
    const stored = await backend.put(next, summariseRecord(next), expectedRevision)
    if (stored) return next
    const current = await backend.get(next.dungeon.id)
    throw new StoreError('conflict', 'The dungeon was changed somewhere else.', current?.revision)
  }

  return {
    /**
     * Lists dungeons, most recently updated first.
     *
     * @param scope Whether to list dungeons in use or in the trash.
     * @returns The summaries.
     */
    async list(scope: ListScope = 'active'): Promise<DungeonSummary[]> {
      const summaries = await backend.summaries()
      const wanted = summaries.filter(
        (summary) => (summary.trashedAt === undefined) === (scope === 'active'),
      )
      return sortSummaries(wanted)
    },

    /**
     * Loads a dungeon.
     *
     * @param id The dungeon's ID.
     * @returns The stored record.
     */
    load(id) {
      return requireRecord(id)
    },

    /**
     * Stores a new dungeon.
     *
     * @param dungeon A valid dungeon whose ID is not yet stored.
     * @returns The stored record.
     */
    async create(dungeon) {
      assertStorable(dungeon)
      const now = clock()
      const record: DungeonRecord = {
        dungeon,
        revision: 1,
        createdAt: now,
        updatedAt: now,
        trashedAt: undefined,
      }
      const stored = await backend.put(record, summariseRecord(record), undefined)
      if (!stored) {
        throw new StoreError('already-exists', `A dungeon '${dungeon.id}' is already stored.`)
      }
      return record
    },

    /**
     * Saves a new version of a dungeon.
     *
     * @param id The dungeon's ID.
     * @param dungeon The new version.
     * @param baseRevision The revision the new version was made from.
     * @returns The stored record.
     */
    async save(id, dungeon, baseRevision) {
      if (dungeon.id !== id) {
        throw new StoreError('invalid', `The dungeon's ID '${dungeon.id}' does not match '${id}'.`)
      }
      assertStorable(dungeon)

      const current = await requireRecord(id)
      if (current.trashedAt !== undefined) {
        throw new StoreError('trashed', 'The dungeon is in the trash. Restore it before saving.')
      }
      if (current.revision !== baseRevision) {
        throw new StoreError(
          'conflict',
          'The dungeon was changed somewhere else.',
          current.revision,
        )
      }
      return replaceRecord(
        { ...current, dungeon, revision: current.revision + 1, updatedAt: clock() },
        current.revision,
      )
    },

    /**
     * Moves a dungeon to the trash.
     *
     * @param id The dungeon's ID.
     */
    async trash(id) {
      const current = await requireRecord(id)
      if (current.trashedAt !== undefined) return
      await replaceRecord(
        { ...current, revision: current.revision + 1, trashedAt: clock() },
        current.revision,
      )
    },

    /**
     * Takes a dungeon out of the trash.
     *
     * @param id The dungeon's ID.
     */
    async restore(id) {
      const current = await requireRecord(id)
      if (current.trashedAt === undefined) return
      await replaceRecord(
        { ...current, revision: current.revision + 1, trashedAt: undefined },
        current.revision,
      )
    },

    /**
     * Permanently deletes a dungeon that is in the trash.
     *
     * @param id The dungeon's ID.
     */
    async remove(id) {
      const current = await requireRecord(id)
      if (current.trashedAt === undefined) {
        throw new StoreError(
          'not-trashed',
          'Only dungeons in the trash can be deleted permanently.',
        )
      }
      await backend.delete(id)
    },
  }
}
