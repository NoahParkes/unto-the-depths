import type { Id } from '../schema/primitives'
import type { DungeonRecord, DungeonSummary } from './records'

/**
 * The storage port: the only thing a storage adapter has to provide. It holds no rules about
 * validity, trash or revisions. {@link createLibraryStore} adds those, so they behave the same
 * whatever the storage is.
 */
export interface LibraryBackend {
  /**
   * Reads one record.
   *
   * @param id The dungeon's ID.
   * @returns The record, or undefined if there is none.
   */
  get(id: Id): Promise<DungeonRecord | undefined>

  /**
   * Reads the summaries of every stored dungeon, in any order. This must not load the documents.
   *
   * @returns The summaries.
   */
  summaries(): Promise<DungeonSummary[]>

  /**
   * Writes a record together with its summary, as one atomic step that also checks the stored
   * revision, so two writers can never both succeed from the same starting point.
   *
   * @param record The record to store. Its dungeon's ID is the key.
   * @param summary The summary of that record, stored beside it.
   * @param expectedRevision The revision that must be stored now, or undefined if nothing may be stored yet.
   * @returns True if the write happened, or false if the stored revision was not the expected one,
   * in which case nothing changed.
   */
  put(
    record: DungeonRecord,
    summary: DungeonSummary,
    expectedRevision: number | undefined,
  ): Promise<boolean>

  /**
   * Deletes a record and its summary. Deleting an ID that is not stored does nothing.
   *
   * @param id The dungeon's ID.
   */
  delete(id: Id): Promise<void>
}
