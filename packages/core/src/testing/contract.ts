import { describe, expect, it } from 'vitest'
import type { LibraryBackend } from '../library/backend'
import { summariseRecord, type DungeonRecord } from '../library/records'
import type { Dungeon } from '../schema/dungeon'
import { createRoomFixture, createRowDungeonFixture } from './fixtures'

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
function makeRecord(id: string, revision: number, title: string = id): DungeonRecord {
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
  })
}
