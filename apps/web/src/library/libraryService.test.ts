import {
  createDungeon,
  createEchoingCisternFixture,
  createLibraryStore,
  createMemoryBackend,
  createSequentialIdGenerator,
  type Id,
  type LibraryStore,
} from '@utd/core'
import { describe, expect, it } from 'vitest'
import type { NoticeInput } from '../announce/notices.ts'
import { createLibraryService, type LibraryService } from './libraryService.ts'

/**
 * Builds a service on top of a store, recording every notice it shows.
 *
 * @param store The store to use.
 * @returns The service and the notices shown so far.
 */
function build(store: LibraryStore) {
  const shown: NoticeInput[] = []
  const service = createLibraryService({
    store,
    newId: createSequentialIdGenerator('id'),
    notices: {
      show: (input) => {
        shown.push(input)
        return shown.length
      },
    },
  })
  return { service, shown }
}

/**
 * Builds a service on an in-memory store whose clock ticks forward on every read.
 *
 * @returns The store, the service and the notices shown so far.
 */
function setup() {
  let now = 1000
  const store = createLibraryStore(createMemoryBackend(), () => now++)
  return { store, ...build(store) }
}

/**
 * Creates a dungeon and returns its ID, failing the test if it could not be created.
 *
 * @param service The service.
 * @returns The new dungeon's ID.
 */
async function createOne(service: LibraryService): Promise<Id> {
  const id = await service.create()
  if (id === undefined) throw new Error('The dungeon could not be created')
  return id
}

describe('createLibraryService', () => {
  it('starts loading, and reads both lists when refreshed', async () => {
    const { service } = setup()
    expect(service.state().status).toBe('loading')

    await service.refresh()

    expect(service.state()).toMatchObject({
      status: 'ready',
      active: [],
      trashed: [],
      failure: undefined,
    })
  })

  it('creates an empty dungeon with one room and lists it', async () => {
    const { service } = setup()

    const id = await createOne(service)

    expect(service.state().active.map((s) => [s.id, s.title, s.roomCount])).toEqual([[id, '', 1]])
  })

  it('renames a dungeon, trimming the title, and says so', async () => {
    const { store, service, shown } = setup()
    const id = await createOne(service)

    expect(await service.rename(id, '  The Cistern  ')).toBe(true)

    expect(service.state().active[0]?.title).toBe('The Cistern')
    expect((await store.load(id)).revision).toBe(2)
    expect(shown.at(-1)).toMatchObject({ kind: 'success', message: 'Renamed to "The Cistern".' })
  })

  it('does not save, or say anything, when the title is unchanged', async () => {
    const { store, service, shown } = setup()
    const id = await createOne(service)
    await service.rename(id, 'The Cistern')
    const noticesBefore = shown.length

    expect(await service.rename(id, 'The Cistern ')).toBe(true)

    expect((await store.load(id)).revision).toBe(2)
    expect(shown).toHaveLength(noticesBefore)
  })

  it('reports a failure to rename in an error notice', async () => {
    const { service, shown } = setup()

    expect(await service.rename('missing', 'x')).toBe(false)

    expect(shown.at(-1)?.kind).toBe('error')
    expect(shown.at(-1)?.message).toContain('Could not rename the dungeon.')
  })

  it('duplicates a dungeon with new IDs throughout and a copy title, leaving the original alone', async () => {
    const { store, service } = setup()
    const id = await createOne(service)
    await service.rename(id, 'Cistern')

    const copyId = await service.duplicate(id)

    expect(copyId).toBeDefined()
    expect(copyId).not.toBe(id)
    expect(
      service
        .state()
        .active.map((s) => s.title)
        .sort(),
    ).toEqual(['Cistern', 'Cistern (copy)'])
    const original = await store.load(id)
    const copy = await store.load(copyId ?? '')
    expect(original.revision).toBe(2)
    expect(copy.dungeon.roomOrder).toHaveLength(original.dungeon.roomOrder.length)
    expect(copy.dungeon.roomOrder[0]).not.toBe(original.dungeon.roomOrder[0])
  })

  it('moves a dungeon to the trash with an Undo notice, and undoing restores it', async () => {
    const { service, shown } = setup()
    const id = await createOne(service)

    expect(await service.trash(id)).toBe(true)

    expect(service.state().active).toEqual([])
    expect(service.state().trashed.map((s) => s.id)).toEqual([id])
    const notice = shown.at(-1)
    expect(notice?.message).toBe('Moved "Untitled dungeon" to the trash.')
    expect(notice?.action?.label).toBe('Undo')

    notice?.action?.run()
    await service.whenIdle()

    expect(service.state().active.map((s) => s.id)).toEqual([id])
    expect(service.state().trashed).toEqual([])
    expect(shown.at(-1)?.message).toBe('Restored "Untitled dungeon".')
  })

  it('restores a dungeon from the trash', async () => {
    const { service, shown } = setup()
    const id = await createOne(service)
    await service.trash(id)

    expect(await service.restore(id)).toBe(true)

    expect(service.state().active.map((s) => s.id)).toEqual([id])
    expect(shown.at(-1)?.kind).toBe('success')
  })

  it('deletes only dungeons that are in the trash', async () => {
    const { store, service, shown } = setup()
    const id = await createOne(service)

    expect(await service.removeForever(id)).toBe(false)
    expect(shown.at(-1)?.kind).toBe('error')
    expect(service.state().active).toHaveLength(1)

    await service.trash(id)
    expect(await service.removeForever(id)).toBe(true)

    expect(service.state().trashed).toEqual([])
    await expect(store.load(id)).rejects.toMatchObject({ code: 'not-found' })
    expect(shown.at(-1)?.message).toBe('Deleted "Untitled dungeon" permanently.')
  })

  it('reports a failure to read, and recovers when reading works again', async () => {
    const real = createLibraryStore(createMemoryBackend(), () => 1)
    let broken = true
    const store: LibraryStore = {
      ...real,
      list: (scope) => (broken ? Promise.reject(new Error('disk on fire')) : real.list(scope)),
    }
    const { service } = build(store)

    await service.refresh()
    expect(service.state()).toMatchObject({ status: 'failed', failure: 'disk on fire' })

    broken = false
    await service.refresh()
    expect(service.state()).toMatchObject({ status: 'ready', failure: undefined })
  })

  it('drops the result of a read that finishes after a newer one', async () => {
    const real = createLibraryStore(createMemoryBackend(), () => 1)
    let calls = 0
    let release = (): void => undefined
    const gate = new Promise<void>((resolve) => {
      release = resolve
    })
    const store: LibraryStore = {
      ...real,
      list: async (scope) => {
        const mine = calls++
        const snapshot = await real.list(scope)
        if (mine < 2) await gate
        return snapshot
      },
    }
    const { service } = build(store)

    const stale = service.refresh()
    await real.create(createDungeon({ newId: createSequentialIdGenerator('x') }))
    await service.refresh()
    expect(service.state().active).toHaveLength(1)

    release()
    await stale

    expect(service.state().active).toHaveLength(1)
  })

  it('tells subscribers about changes, until they unsubscribe', async () => {
    const { service } = setup()
    let calls = 0
    const unsubscribe = service.subscribe(() => {
      calls += 1
    })

    await service.refresh()
    expect(calls).toBe(1)

    unsubscribe()
    await service.refresh()
    expect(calls).toBe(1)
  })
})

describe('adding dungeons from outside', () => {
  it('adds a copy with new IDs and the same title', async () => {
    const { store, service } = setup()
    const example = createEchoingCisternFixture()

    const id = await service.addDungeon(example, { keepIdIfFree: false, markAsCopy: false })

    expect(id).toBeDefined()
    expect(id).not.toBe(example.id)
    const record = await store.load(id ?? '')
    expect(record.dungeon.title).toBe('Echoing Cistern')
    expect(record.dungeon.roomOrder).toHaveLength(12)
    expect(record.dungeon.roomOrder).not.toContain('r1')
    expect(service.state().active.map((summary) => summary.id)).toEqual([id])
  })

  it('keeps the ID of a restored dungeon when it is free, and copies it when it is taken', async () => {
    const { service } = setup()
    const example = createEchoingCisternFixture()
    const restore = { keepIdIfFree: true, markAsCopy: true }

    const first = await service.addDungeon(example, restore)
    const second = await service.addDungeon(example, restore)

    expect(first).toBe(example.id)
    expect(second).not.toBe(example.id)
    expect(
      service
        .state()
        .active.map((summary) => summary.title)
        .sort(),
    ).toEqual(['Echoing Cistern', 'Echoing Cistern (copy)'])
  })

  it('reports a dungeon that cannot be added, and adds nothing', async () => {
    const { service, shown } = setup()
    const broken = { ...createEchoingCisternFixture(), roomOrder: [] }

    const id = await service.addDungeon(broken, { keepIdIfFree: true, markAsCopy: true })

    expect(id).toBeUndefined()
    expect(shown.at(-1)?.kind).toBe('error')
    expect(service.state().active).toEqual([])
  })
})
