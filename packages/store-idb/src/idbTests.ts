import { createLibraryStore, summariseRecord } from '@utd/core'
import {
  makeDungeon,
  makeRecord,
  runBackendContract,
  runLibraryStoreContract,
} from '@utd/core/testing'
import { describe, expect, it } from 'vitest'
import { createIdbBackend } from './idbBackend'

/**
 * Counts the databases made so far, so every test gets its own.
 */
let databaseCount = 0

/**
 * Makes a database name that no other test uses.
 *
 * @returns A new, unique name.
 */
function nextDatabaseName(): string {
  databaseCount += 1
  return `utd-test-${Date.now()}-${databaseCount}`
}

/**
 * Registers every test for the IndexedDB backend: the shared backend and store contracts, and
 * the tests that are specific to IndexedDB. The caller decides which IndexedDB it runs against,
 * a fake in Node or the real one in a browser.
 *
 * @param label A name for this run, shown in the test report.
 */
export function registerIdbTests(label: string): void {
  runBackendContract(label, () => createIdbBackend({ databaseName: nextDatabaseName() }))
  runLibraryStoreContract(label, (clock) =>
    createLibraryStore(createIdbBackend({ databaseName: nextDatabaseName() }), clock),
  )

  describe(`${label} IndexedDB backend`, () => {
    it('keeps what was stored when the connection is closed and opened again', async () => {
      const databaseName = nextDatabaseName()
      const record = makeRecord('a', 1, 'Kept')
      const first = createIdbBackend({ databaseName })
      await first.put(record, summariseRecord(record), undefined)
      await first.close()

      const second = createIdbBackend({ databaseName })
      expect(await second.get('a')).toEqual(record)
      expect(await second.summaries()).toEqual([summariseRecord(record)])
      await second.close()
    })

    it('keeps separate databases separate', async () => {
      const one = createIdbBackend({ databaseName: nextDatabaseName() })
      const two = createIdbBackend({ databaseName: nextDatabaseName() })
      const record = makeRecord('a', 1)
      await one.put(record, summariseRecord(record), undefined)

      expect(await two.get('a')).toBeUndefined()
      expect(await two.summaries()).toEqual([])
      await one.close()
      await two.close()
    })

    it('reconnects by itself when used after being closed', async () => {
      const backend = createIdbBackend({ databaseName: nextDatabaseName() })
      const record = makeRecord('a', 1)
      await backend.put(record, summariseRecord(record), undefined)

      await backend.close()
      await backend.close()

      expect(await backend.get('a')).toEqual(record)
      await backend.close()
    })

    it('stores whole dungeons, including a record that is in the trash', async () => {
      const store = createLibraryStore(
        createIdbBackend({ databaseName: nextDatabaseName() }),
        () => 5000,
      )
      await store.create(makeDungeon('a', 'Echo'))
      await store.trash('a')

      const trashed = await store.list('trashed')
      expect(trashed).toHaveLength(1)
      expect(trashed[0]).toMatchObject({ id: 'a', title: 'Echo', trashedAt: 5000, revision: 2 })
      expect((await store.load('a')).dungeon.title).toBe('Echo')
    })
  })
}
