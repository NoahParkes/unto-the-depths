import type { LibraryBackend } from './backend'
import type { DungeonRecord, DungeonSummary } from './records'

/**
 * Creates a backend that keeps everything in memory. It is the reference for how a backend behaves,
 * and is useful in tests and for a session that should leave nothing behind.
 *
 * @returns An empty backend.
 */
export function createMemoryBackend(): LibraryBackend {
  const records = new Map<string, DungeonRecord>()
  const summaries = new Map<string, DungeonSummary>()

  return {
    /**
     * Reads one record.
     *
     * @param id The dungeon's ID.
     * @returns The record, or undefined if there is none.
     */
    async get(id) {
      return records.get(id)
    },

    /**
     * Reads the summaries of every stored dungeon.
     *
     * @returns The summaries.
     */
    async summaries() {
      return [...summaries.values()]
    },

    /**
     * Writes a record and its summary if the stored revision is the expected one.
     *
     * @param record The record to store.
     * @param summary The summary to store beside it.
     * @param expectedRevision The revision that must be stored now, or undefined if none may be.
     * @returns True if the write happened.
     */
    async put(record, summary, expectedRevision) {
      const id = record.dungeon.id
      if (records.get(id)?.revision !== expectedRevision) return false
      records.set(id, record)
      summaries.set(id, summary)
      return true
    },

    /**
     * Deletes a record and its summary.
     *
     * @param id The dungeon's ID.
     */
    async delete(id) {
      records.delete(id)
      summaries.delete(id)
    },
  }
}
