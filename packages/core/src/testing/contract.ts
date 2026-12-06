import { describe, expect, it } from 'vitest'
import type { LibraryBackend } from '../library/backend'
import { summariseRecord, type DungeonRecord } from '../library/records'
import { StoreError, type LibraryStore, type StoreErrorCode } from '../library/store'
import type { Dungeon } from '../schema/dungeon'
import {
  createLooseRoomDungeonFixture,
  createRoomFixture,
  createRowDungeonFixture,
} from './fixtures'

/**
 * A clock tests can move forward by hand.
 *
 * @argument now Reads the current time in milliseconds.
 * @argument advance Moves the time forward.
 */
export interface TestClock {
  readonly now: () => number
  readonly advance: (milliseconds: number) => void
}

/**
 * Creates a clock that only moves when told to.
 *
 * @param start The starting time in milliseconds.
 * @returns The clock.
 */
export function createTestClock(start = 1000): TestClock {
  let time = start
  return {
    now: () => time,
    advance: (milliseconds) => {
      time += milliseconds
    },
  }
}

/**
 * Builds a valid two-room dungeon with the given identity.
 *
 * @param id The dungeon's ID.
 * @param title The dungeon's title. Defaults to the ID.
 * @returns A dungeon fixture.
 */
export function makeDungeon(id: string, title: string = id): Dungeon {
  return { ...createRowDungeonFixture(2), id, title }
}

/**
 * Builds a dungeon that fails validation, because its two rooms share a cell.
 *
 * @param id The dungeon's ID.
 * @returns An invalid dungeon fixture.
 */
export function makeInvalidDungeon(id: string): Dungeon {
  const dungeon = makeDungeon(id)
  return {
    ...dungeon,
    rooms: { ...dungeon.rooms, r2: createRoomFixture('r2', { col: 0, row: 0 }) },
  }
}

/**
 * Makes a backend, possibly after some asynchronous setup.
 */
export type BackendFactory = () => LibraryBackend | Promise<LibraryBackend>

/**
 * Builds a record with fixed dates.
 *
 * @param id The dungeon's ID.
 * @param revision The record's revision.
 * @param title The dungeon's title. Defaults to the ID.
 * @returns A record fixture.
 */
export function makeRecord(id: string, revision: number, title: string = id): DungeonRecord {
  return {
    dungeon: makeDungeon(id, title),
    revision,
    createdAt: 1,
    updatedAt: 2,
    trashedAt: undefined,
  }
}

/**
 * Registers the tests every library backend must pass. Run it against each storage adapter, with a
 * factory that returns an empty backend each time it is called.
 *
 * @param label A name for the adapter, shown in the test report.
 * @param createBackend Makes an empty backend.
 */
export function runBackendContract(label: string, createBackend: BackendFactory): void {
  describe(`${label} library backend contract`, () => {
    it('has nothing stored at first', async () => {
      const backend = await createBackend()
      expect(await backend.get('a')).toBeUndefined()
      expect(await backend.summaries()).toEqual([])
    })

    it('stores a new record with its summary when none exists', async () => {
      const backend = await createBackend()
      const record = makeRecord('a', 1)
      expect(await backend.put(record, summariseRecord(record), undefined)).toBe(true)
      expect(await backend.get('a')).toEqual(record)
      expect(await backend.summaries()).toEqual([summariseRecord(record)])
    })

    it('refuses a write whose expected revision does not match, changing nothing', async () => {
      const backend = await createBackend()
      const first = makeRecord('a', 1, 'First')
      await backend.put(first, summariseRecord(first), undefined)

      const other = makeRecord('a', 2, 'Other')
      expect(await backend.put(other, summariseRecord(other), undefined)).toBe(false)
      expect(await backend.put(other, summariseRecord(other), 5)).toBe(false)
      expect(await backend.get('a')).toEqual(first)
      expect(await backend.summaries()).toEqual([summariseRecord(first)])
    })

    it('replaces a record when the expected revision matches, updating its summary', async () => {
      const backend = await createBackend()
      const first = makeRecord('a', 1, 'First')
      const second = makeRecord('a', 2, 'Second')
      await backend.put(first, summariseRecord(first), undefined)

      expect(await backend.put(second, summariseRecord(second), 1)).toBe(true)
      expect(await backend.get('a')).toEqual(second)
      expect(await backend.summaries()).toEqual([summariseRecord(second)])
    })

    it('deletes a record with its summary, leaves others alone, and ignores unknown IDs', async () => {
      const backend = await createBackend()
      for (const id of ['a', 'b']) {
        const record = makeRecord(id, 1)
        await backend.put(record, summariseRecord(record), undefined)
      }

      await backend.delete('a')
      await expect(backend.delete('ghost')).resolves.toBeUndefined()

      expect(await backend.get('a')).toBeUndefined()
      expect(await backend.get('b')).toEqual(makeRecord('b', 1))
      expect((await backend.summaries()).map((summary) => summary.id)).toEqual(['b'])
    })

    it('lets an ID be written again after it has been deleted', async () => {
      const backend = await createBackend()
      const record = makeRecord('a', 1)
      await backend.put(record, summariseRecord(record), undefined)
      await backend.delete('a')
      expect(await backend.put(record, summariseRecord(record), undefined)).toBe(true)
    })

    it('lets only one of two simultaneous writers succeed', async () => {
      const backend = await createBackend()
      const first = makeRecord('a', 1, 'First')
      const second = makeRecord('a', 1, 'Second')

      const results = await Promise.all([
        backend.put(first, summariseRecord(first), undefined),
        backend.put(second, summariseRecord(second), undefined),
      ])

      expect(results.filter(Boolean)).toHaveLength(1)
      const winner = results[0] === true ? first : second
      expect(await backend.get('a')).toEqual(winner)
      expect(await backend.summaries()).toEqual([summariseRecord(winner)])
    })
  })
}

/**
 * Makes a library store that reads time from the given clock, possibly after some asynchronous setup.
 */
export type StoreFactory = (clock: () => number) => LibraryStore | Promise<LibraryStore>

/**
 * Waits for a promise that must fail with a store error, and checks its code.
 *
 * @param promise The operation expected to fail.
 * @param code The code the error must have.
 * @returns The error, for further checks.
 * @throws {Error} If the promise succeeds or fails with something else.
 */
async function expectStoreError(
  promise: Promise<unknown>,
  code: StoreErrorCode,
): Promise<StoreError> {
  const error: unknown = await promise.then(
    () => undefined,
    (reason: unknown) => reason,
  )
  if (!(error instanceof StoreError)) {
    throw new Error(`Expected a StoreError with code '${code}', received ${String(error)}`)
  }
  expect(error.code).toBe(code)
  return error
}

/**
 * Registers the tests every library store must pass. It is run against a store built on each backend.
 *
 * @param label A name for the store, shown in the test report.
 * @param createStore Makes an empty store that reads time from the given clock.
 */
export function runLibraryStoreContract(label: string, createStore: StoreFactory): void {
  /**
   * Makes an empty store and the clock it reads.
   *
   * @returns The store and its clock.
   */
  async function setup(): Promise<{ store: LibraryStore; clock: TestClock }> {
    const clock = createTestClock()
    return { store: await createStore(clock.now), clock }
  }

  describe(`${label} library store contract`, () => {
    it('starts with nothing in use and nothing in the trash', async () => {
      const { store } = await setup()
      expect(await store.list()).toEqual([])
      expect(await store.list('trashed')).toEqual([])
    })

    it('creates a dungeon at revision 1 with the time from the clock, and loads it back', async () => {
      const { store } = await setup()
      const dungeon = makeDungeon('a')

      const created = await store.create(dungeon)
      expect(created).toMatchObject({ revision: 1, createdAt: 1000, updatedAt: 1000 })
      expect(created.trashedAt).toBeUndefined()

      const loaded = await store.load('a')
      expect(loaded.dungeon).toEqual(dungeon)
      expect(loaded.revision).toBe(1)
    })

    it('refuses to create a dungeon whose ID is already stored', async () => {
      const { store } = await setup()
      await store.create(makeDungeon('a', 'First'))
      await expectStoreError(store.create(makeDungeon('a', 'Second')), 'already-exists')
      expect((await store.load('a')).dungeon.title).toBe('First')
    })

    it('refuses to create an invalid dungeon, and stores nothing', async () => {
      const { store } = await setup()
      await expectStoreError(store.create(makeInvalidDungeon('a')), 'invalid')
      expect(await store.list()).toEqual([])
    })

    it('accepts a dungeon that has warnings but no errors', async () => {
      const { store } = await setup()
      const loose: Dungeon = { ...createLooseRoomDungeonFixture(), id: 'loose' }
      await store.create(loose)
      const saved = await store.save('loose', { ...loose, title: 'Still loose' }, 1)
      expect(saved.revision).toBe(2)
    })

    it('lists the most recently updated dungeon first, with what a list needs', async () => {
      const { store, clock } = await setup()
      for (const id of ['a', 'b', 'c']) {
        await store.create(makeDungeon(id, id.toUpperCase()))
        clock.advance(10)
      }

      const summaries = await store.list()
      expect(summaries.map((summary) => summary.id)).toEqual(['c', 'b', 'a'])
      expect(summaries[0]).toMatchObject({
        id: 'c',
        title: 'C',
        hostilityTier: 0,
        roomCount: 2,
        revision: 1,
        createdAt: 1020,
        updatedAt: 1020,
      })
    })

    it('orders dungeons updated at the same moment by ID', async () => {
      const { store } = await setup()
      await store.create(makeDungeon('y'))
      await store.create(makeDungeon('x'))
      expect((await store.list()).map((summary) => summary.id)).toEqual(['x', 'y'])
    })

    it('saves a new version, raising the revision and the update time but not the creation time', async () => {
      const { store, clock } = await setup()
      await store.create(makeDungeon('a'))
      clock.advance(50)

      const saved = await store.save('a', makeDungeon('a', 'Edited'), 1)

      expect(saved).toMatchObject({ revision: 2, createdAt: 1000, updatedAt: 1050 })
      expect((await store.load('a')).dungeon.title).toBe('Edited')
      expect((await store.list())[0]).toMatchObject({
        title: 'Edited',
        revision: 2,
        updatedAt: 1050,
      })
    })

    it('reports a conflict, with the current revision, when a save started from an old revision', async () => {
      const { store } = await setup()
      await store.create(makeDungeon('a'))
      await store.save('a', makeDungeon('a', 'Edited'), 1)

      const error = await expectStoreError(
        store.save('a', makeDungeon('a', 'Stale'), 1),
        'conflict',
      )

      expect(error.currentRevision).toBe(2)
      expect((await store.load('a')).dungeon.title).toBe('Edited')
    })

    it('refuses saves for an unknown dungeon, a mismatched ID or an invalid dungeon', async () => {
      const { store } = await setup()
      await store.create(makeDungeon('a'))

      await expectStoreError(store.save('ghost', makeDungeon('ghost'), 1), 'not-found')
      await expectStoreError(store.save('a', makeDungeon('b'), 1), 'invalid')
      await expectStoreError(store.save('a', makeInvalidDungeon('a'), 1), 'invalid')
      expect((await store.load('a')).revision).toBe(1)
    })

    it('moves a dungeon to the trash without deleting it, and refuses to save it there', async () => {
      const { store, clock } = await setup()
      const dungeon = makeDungeon('a')
      await store.create(dungeon)
      clock.advance(100)

      await store.trash('a')

      expect(await store.list()).toEqual([])
      expect(await store.list('trashed')).toHaveLength(1)
      expect((await store.list('trashed'))[0]).toMatchObject({
        id: 'a',
        trashedAt: 1100,
        revision: 2,
      })
      expect((await store.load('a')).dungeon).toEqual(dungeon)

      clock.advance(100)
      await store.trash('a')
      expect((await store.list('trashed'))[0]).toMatchObject({ trashedAt: 1100, revision: 2 })

      await expectStoreError(store.save('a', dungeon, 2), 'trashed')
    })

    it('restores a dungeon from the trash, and a stale editor cannot overwrite it', async () => {
      const { store } = await setup()
      const dungeon = makeDungeon('a')
      await store.create(dungeon)
      await store.trash('a')
      await store.restore('a')

      expect((await store.list()).map((summary) => summary.id)).toEqual(['a'])
      expect(await store.list('trashed')).toEqual([])
      const restored = await store.load('a')
      expect(restored.revision).toBe(3)
      expect(restored.trashedAt).toBeUndefined()

      await store.restore('a')
      expect((await store.load('a')).revision).toBe(3)

      await expectStoreError(store.save('a', dungeon, 1), 'conflict')
      const saved = await store.save('a', makeDungeon('a', 'Back'), 3)
      expect(saved.revision).toBe(4)
    })

    it('deletes permanently only from the trash', async () => {
      const { store } = await setup()
      await store.create(makeDungeon('a'))
      await expectStoreError(store.remove('a'), 'not-trashed')

      await store.trash('a')
      await store.remove('a')

      await expectStoreError(store.load('a'), 'not-found')
      expect(await store.list('trashed')).toEqual([])
      await expectStoreError(store.remove('a'), 'not-found')
    })

    it('reports not-found for every operation on an unknown dungeon', async () => {
      const { store } = await setup()
      const actions: (() => Promise<unknown>)[] = [
        () => store.load('ghost'),
        () => store.trash('ghost'),
        () => store.restore('ghost'),
        () => store.remove('ghost'),
      ]
      for (const action of actions) await expectStoreError(action(), 'not-found')
    })

    it('lets only one of two simultaneous saves from the same revision succeed', async () => {
      const { store } = await setup()
      await store.create(makeDungeon('a'))

      const outcomes = await Promise.allSettled([
        store.save('a', makeDungeon('a', 'One'), 1),
        store.save('a', makeDungeon('a', 'Two'), 1),
      ])

      const failures = outcomes.filter(
        (outcome): outcome is PromiseRejectedResult => outcome.status === 'rejected',
      )
      expect(outcomes.filter((outcome) => outcome.status === 'fulfilled')).toHaveLength(1)
      expect(failures).toHaveLength(1)
      expect(failures[0]?.reason).toBeInstanceOf(StoreError)
      expect(failures[0]?.reason).toMatchObject({ code: 'conflict' })
      expect((await store.load('a')).revision).toBe(2)
    })
  })
}
