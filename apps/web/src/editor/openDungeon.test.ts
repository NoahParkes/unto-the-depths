import {
  createDungeon,
  createLibraryStore,
  createMemoryBackend,
  createSequentialIdGenerator,
  type LibraryStore,
} from '@utd/core'
import { describe, expect, it } from 'vitest'
import { openDungeon } from './openDungeon.ts'

/**
 * Builds an in-memory store holding one new dungeon.
 *
 * @returns The store and the dungeon's ID.
 */
async function setup(): Promise<{ store: LibraryStore; id: string }> {
  const store = createLibraryStore(createMemoryBackend(), () => 1000)
  const dungeon = createDungeon({ newId: createSequentialIdGenerator('d') }, { title: 'Cistern' })
  await store.create(dungeon)
  return { store, id: dungeon.id }
}

describe('openDungeon', () => {
  it('gives the record of a dungeon that is in use', async () => {
    const { store, id } = await setup()

    const result = await openDungeon(store, id)

    expect(result.kind).toBe('ready')
    if (result.kind === 'ready') expect(result.record.dungeon.title).toBe('Cistern')
  })

  it('says when a dungeon is in the trash, and still gives its record', async () => {
    const { store, id } = await setup()
    await store.trash(id)

    const result = await openDungeon(store, id)

    expect(result.kind).toBe('trashed')
    if (result.kind === 'trashed') expect(result.record.dungeon.id).toBe(id)
  })

  it('says when there is no such dungeon', async () => {
    const { store } = await setup()

    expect(await openDungeon(store, 'missing')).toEqual({ kind: 'not-found' })
  })

  it('reports any other failure with its message, without throwing', async () => {
    const { store, id } = await setup()
    const broken: Pick<LibraryStore, 'load'> = {
      load: () => Promise.reject(new Error('disk on fire')),
    }

    expect(await openDungeon(broken, id)).toEqual({ kind: 'failed', message: 'disk on fire' })
    expect(await openDungeon({ load: () => Promise.reject('oops') }, id)).toEqual({
      kind: 'failed',
      message: 'Something went wrong.',
    })
    expect((await openDungeon(store, id)).kind).toBe('ready')
  })
})
