import { describe, expect, it } from 'vitest'
import { createLibraryStore } from '../library/libraryStore'
import { createMemoryBackend } from '../library/memoryBackend'
import { settle } from './async'
import { createTestClock, makeDungeon } from './contract'
import { createControlledStore } from './controlledStore'

/**
 * Creates a real in-memory store holding one dungeon, and a controlled wrapper around it.
 *
 * @returns The inner store and the wrapper.
 */
async function setup() {
  const clock = createTestClock()
  const inner = createLibraryStore(createMemoryBackend(), clock.now)
  await inner.create(makeDungeon('a'))
  return { inner, controlled: createControlledStore(inner) }
}

describe('createControlledStore', () => {
  it('forwards saves to the inner store and records each call', async () => {
    const { inner, controlled } = await setup()
    const edited = makeDungeon('a', 'Edited')

    const record = await controlled.store.save('a', edited, 1)

    expect(record.revision).toBe(2)
    expect(controlled.calls).toEqual([{ id: 'a', dungeon: edited, baseRevision: 1 }])
    expect((await inner.load('a')).dungeon.title).toBe('Edited')
  })

  it('fails saves with the queued errors, one per save and in order, then succeeds', async () => {
    const { controlled } = await setup()
    const first = new Error('first')
    const second = new Error('second')
    controlled.failNext(first)
    controlled.failNext(second)
    const edited = makeDungeon('a', 'Edited')

    await expect(controlled.store.save('a', edited, 1)).rejects.toBe(first)
    await expect(controlled.store.save('a', edited, 1)).rejects.toBe(second)
    await expect(controlled.store.save('a', edited, 1)).resolves.toMatchObject({ revision: 2 })
    expect(controlled.calls).toHaveLength(3)
  })

  it('holds saves until they are released', async () => {
    const { controlled } = await setup()
    controlled.hold()
    let finished = false
    const saving = controlled.store.save('a', makeDungeon('a', 'Edited'), 1).then(() => {
      finished = true
    })

    await settle()
    expect(finished).toBe(false)

    controlled.release()
    await saving
    expect(finished).toBe(true)
  })
})
