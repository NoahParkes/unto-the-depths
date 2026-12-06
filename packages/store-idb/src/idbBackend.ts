import type { DungeonRecord, DungeonSummary, LibraryBackend } from '@utd/core'
import { openDB, type DBSchema, type IDBPDatabase } from 'idb'

/**
 * The name of the database the app uses.
 */
export const DEFAULT_DATABASE_NAME = 'unto-the-depths'

/**
 * The version of the database layout. Raise it, and handle the older versions in the upgrade
 * callback, whenever the stores or indexes change.
 */
const DATABASE_VERSION = 1

/**
 * The name of the object store that holds whole records, keyed by the dungeon's ID.
 */
const RECORDS = 'records'

/**
 * The name of the object store that holds summaries, so lists can be read without loading documents.
 */
const SUMMARIES = 'summaries'

/**
 * The layout of the database, which lets the library check every store name and value type.
 */
interface LibrarySchema extends DBSchema {
  records: { key: string; value: DungeonRecord }
  summaries: { key: string; value: DungeonSummary }
}

/**
 * Choices for the IndexedDB backend.
 *
 * @argument databaseName The name of the database. Defaults to {@link DEFAULT_DATABASE_NAME}. Tests
 * give each backend its own name so they never share data.
 */
export interface IdbBackendOptions {
  readonly databaseName?: string | undefined
}

/**
 * A library backend kept in IndexedDB.
 */
export interface IdbBackend extends LibraryBackend {
  /**
   * Closes the connection to the database. The backend opens a new connection by itself if it is
   * used again afterwards.
   *
   * @returns A promise that resolves when the connection is closed.
   */
  close(): Promise<void>
}

/**
 * Creates a backend that stores dungeons in IndexedDB. The database is opened on first use, and
 * every write checks the stored revision and updates the record and its summary in one transaction.
 *
 * @param options Choices for the backend.
 * @returns The backend.
 */
export function createIdbBackend(options: IdbBackendOptions = {}): IdbBackend {
  const databaseName = options.databaseName ?? DEFAULT_DATABASE_NAME
  let connection: Promise<IDBPDatabase<LibrarySchema>> | undefined

  /**
   * Opens the database if it is not open, and returns the shared connection. A connection that fails
   * to open, is closed by the browser, or is asked to close for an upgrade elsewhere is forgotten,
   * so the next call opens a fresh one.
   *
   * @returns The open database.
   */
  function connect(): Promise<IDBPDatabase<LibrarySchema>> {
    if (connection !== undefined) return connection

    const opening: Promise<IDBPDatabase<LibrarySchema>> = openDB<LibrarySchema>(
      databaseName,
      DATABASE_VERSION,
      {
        /**
         * Creates the stores in a new database.
         *
         * @param database The database being created.
         */
        upgrade(database) {
          database.createObjectStore(RECORDS, { keyPath: 'dungeon.id' })
          database.createObjectStore(SUMMARIES, { keyPath: 'id' })
        },
      },
    ).then(
      (database) => {
        const forget = (): void => {
          if (connection === opening) connection = undefined
        }
        database.addEventListener('versionchange', () => {
          database.close()
          forget()
        })
        database.addEventListener('close', forget)
        return database
      },
      (error: unknown) => {
        if (connection === opening) connection = undefined
        throw error
      },
    )

    connection = opening
    return opening
  }

  return {
    /**
     * Reads one record.
     *
     * @param id The dungeon's ID.
     * @returns The record, or undefined if there is none.
     */
    async get(id) {
      const database = await connect()
      return database.get(RECORDS, id)
    },

    /**
     * Reads the summaries of every stored dungeon without loading any document.
     *
     * @returns The summaries.
     */
    async summaries() {
      const database = await connect()
      return database.getAll(SUMMARIES)
    },

    /**
     * Writes a record and its summary if the stored revision is the expected one. The check and the
     * writes happen in one transaction, so two writers can never both succeed from the same revision.
     *
     * @param record The record to store.
     * @param summary The summary to store beside it.
     * @param expectedRevision The revision that must be stored now, or undefined if none may be.
     * @returns True if the write happened.
     */
    async put(record, summary, expectedRevision) {
      const database = await connect()
      const transaction = database.transaction([RECORDS, SUMMARIES], 'readwrite')
      const records = transaction.objectStore(RECORDS)

      const existing = await records.get(record.dungeon.id)
      if (existing?.revision !== expectedRevision) {
        await transaction.done
        return false
      }

      await Promise.all([
        records.put(record),
        transaction.objectStore(SUMMARIES).put(summary),
        transaction.done,
      ])
      return true
    },

    /**
     * Deletes a record and its summary together.
     *
     * @param id The dungeon's ID.
     */
    async delete(id) {
      const database = await connect()
      const transaction = database.transaction([RECORDS, SUMMARIES], 'readwrite')
      await Promise.all([
        transaction.objectStore(RECORDS).delete(id),
        transaction.objectStore(SUMMARIES).delete(id),
        transaction.done,
      ])
    },

    /**
     * Closes the connection.
     */
    async close() {
      const closing = connection
      connection = undefined
      if (closing !== undefined) (await closing).close()
    },
  }
}
