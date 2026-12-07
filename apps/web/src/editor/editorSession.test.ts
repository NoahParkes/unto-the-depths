import {
  createDungeon,
  createLibraryStore,
  createMemoryBackend,
  createSequentialIdGenerator,
  updateDungeon,
  updateRoom,
} from '@utd/core'
import { createFakeTimers, createTestClock } from '@utd/core/testing'
import { describe, expect, it } from 'vitest'
import type { NoticeInput } from '../announce/notices.ts'
import { createEditorSession } from './editorSession.ts'

/**
 * Builds a session on an in-memory store holding one dungeon, recording everything it says.
 *
 * @param initialRoomId The room to select first, if any.
 * @returns The store, the stored record, the session and what it said and showed.
 */
async function setup(initialRoomId?: string) {
  const store = createLibraryStore(createMemoryBackend(), () => 1000)
  const dungeon = createDungeon({ newId: createSequentialIdGenerator('d') }, { title: 'Cistern' })
  const record = await store.create(dungeon)
  const spoken: [string, string][] = []
  const notices: NoticeInput[] = []
  const session = createEditorSession({
    store,
    record,
    newId: createSequentialIdGenerator('n'),
    timers: createFakeTimers(createTestClock(0)),
    now: () => 0,
    initialRoomId,
    announce: (message, politeness) => spoken.push([message, politeness ?? 'polite']),
    notify: (notice) => notices.push(notice),
  })
  return { store, record, session, spoken, notices, entranceId: 'd-2' }
}

describe('createEditorSession', () => {
  it('starts on the entrance, or on the room asked for when it exists', async () => {
    expect((await setup()).session.state().selectedRoomId).toBe('d-2')
    expect((await setup('d-2')).session.state().selectedRoomId).toBe('d-2')
    expect((await setup('missing')).session.state().selectedRoomId).toBe('d-2')
  })

  it('adds a room, selects it, says so, and can undo it', async () => {
    const { session, spoken } = await setup()

    const outcome = session.addRoom('E')

    expect(outcome.kind).toBe('created')
    expect(session.state().dungeon.roomOrder).toHaveLength(2)
    expect(session.state().selectedRoomId).toBe('n-1')
    expect(spoken.at(-1)).toEqual(['Added room 2 to the east.', 'polite'])
    expect(session.state()).toMatchObject({ canUndo: true, undoLabel: 'Add room', canRedo: false })
  })

  it('saves what was added, with the revision raised', async () => {
    const { store, record, session } = await setup()
    session.addRoom('E')

    await session.flush()

    const stored = await store.load(record.dungeon.id)
    expect(stored.revision).toBe(2)
    expect(stored.dungeon.roomOrder).toHaveLength(2)
    expect(session.state().save).toEqual({ kind: 'saved', revision: 2 })
  })

  it('selects a room that is already connected, without recording an edit', async () => {
    const { session, spoken } = await setup()
    session.addRoom('E')
    session.selectEntrance()

    const outcome = session.addRoom('E')

    expect(outcome.kind).toBe('exists')
    expect(session.state().selectedRoomId).toBe('n-1')
    expect(session.state().dungeon.roomOrder).toHaveLength(2)
    expect(session.state().undoLabel).toBe('Add room')
    expect(spoken.at(-1)?.[0]).toBe('Already connected: room 2 is to the east.')
  })

  it('moves along passageways, and says when there is none', async () => {
    const { session, spoken } = await setup()
    session.addRoom('E')
    session.selectEntrance()

    expect(session.move('E')).toEqual({ kind: 'moved', roomId: 'n-1' })
    expect(session.state().selectedRoomId).toBe('n-1')

    expect(session.move('N')).toEqual({ kind: 'none' })
    expect(spoken.at(-1)?.[0]).toBe('No passage to the north.')
    expect(session.state().selectedRoomId).toBe('n-1')
  })

  it('undoes and redoes with spoken labels, and falls back to the entrance when the selected room disappears', async () => {
    const { session, spoken } = await setup()
    session.addRoom('E')

    session.undo()

    expect(session.state().dungeon.roomOrder).toHaveLength(1)
    expect(session.state().selectedRoomId).toBe('d-2')
    expect(session.state()).toMatchObject({ canUndo: false, canRedo: true, redoLabel: 'Add room' })
    expect(spoken.at(-1)?.[0]).toBe('Undid: Add room.')

    session.redo()

    expect(session.state().dungeon.roomOrder).toHaveLength(2)
    expect(spoken.at(-1)?.[0]).toBe('Redid: Add room.')

    session.undo()
    session.undo()
    expect(spoken.at(-1)?.[0]).toBe('Nothing to undo.')
  })

  it('refuses to delete the only room, and says why', async () => {
    const { session, spoken } = await setup()

    expect(session.deleteSelectedRoom().kind).toBe('rejected')

    expect(session.state().dungeon.roomOrder).toHaveLength(1)
    expect(spoken.at(-1)?.[0]).toBe('A dungeon must keep at least one room.')
  })

  it('deletes the selected room with a notice that can undo it', async () => {
    const { session, notices } = await setup()
    session.addRoom('E')

    const outcome = session.deleteSelectedRoom()

    expect(outcome.kind).toBe('deleted')
    expect(session.state().dungeon.roomOrder).toHaveLength(1)
    expect(session.state().selectedRoomId).toBe('d-2')
    expect(notices.at(-1)).toMatchObject({
      kind: 'info',
      message: 'Deleted room 2, Untitled room.',
    })
    expect(notices.at(-1)?.action?.label).toBe('Undo')

    notices.at(-1)?.action?.run()

    expect(session.state().dungeon.roomOrder).toHaveLength(2)
  })

  it('says when deleting a room changes the entrance', async () => {
    const { session, notices } = await setup()
    session.addRoom('E')
    session.selectEntrance()

    session.deleteSelectedRoom()

    expect(notices.at(-1)?.message).toContain('is now the entrance')
    expect(session.state().selectedRoomId).toBe('n-1')
  })

  it('announces a deleted room when no notices are available', async () => {
    const store = createLibraryStore(createMemoryBackend(), () => 1)
    const record = await store.create(createDungeon({ newId: createSequentialIdGenerator('d') }))
    const spoken: string[] = []
    const session = createEditorSession({
      store,
      record,
      newId: createSequentialIdGenerator('n'),
      timers: createFakeTimers(createTestClock(0)),
      now: () => 0,
      announce: (message) => spoken.push(message),
    })
    session.addRoom('E')

    session.deleteSelectedRoom()

    expect(spoken.at(-1)).toBe('Deleted room 2, Untitled room.')
  })

  it('reports a conflict, and lets the person keep their version', async () => {
    const { store, record, session, spoken } = await setup()
    await store.save(
      record.dungeon.id,
      updateDungeon(record.dungeon, { title: 'Changed elsewhere' }),
      record.revision,
    )
    session.addRoom('E')

    await session.flush()

    expect(session.state().save.kind).toBe('conflict')
    expect(
      spoken.some(
        ([message, urgency]) =>
          message.includes('changed somewhere else') && urgency === 'assertive',
      ),
    ).toBe(true)

    await session.keepMine()

    expect(session.state().save.kind).toBe('saved')
    expect((await store.load(record.dungeon.id)).dungeon.roomOrder).toHaveLength(2)
  })

  it('lets the person load the stored version after a conflict, discarding their changes and history', async () => {
    const { store, record, session, spoken } = await setup()
    await store.save(
      record.dungeon.id,
      updateDungeon(record.dungeon, { title: 'Changed elsewhere' }),
      record.revision,
    )
    session.addRoom('E')
    await session.flush()

    await session.reloadStored()

    expect(session.state().dungeon.title).toBe('Changed elsewhere')
    expect(session.state().dungeon.roomOrder).toHaveLength(1)
    expect(session.state()).toMatchObject({ canUndo: false, save: { kind: 'saved' } })
    expect(spoken.at(-1)?.[0]).toBe('Loaded the saved version.')
  })

  it('tells subscribers about changes, keeps the same state between them, and stops after unsubscribing or disposal', async () => {
    const { session } = await setup()
    let calls = 0
    const unsubscribe = session.subscribe(() => {
      calls += 1
    })
    const before = session.state()
    expect(session.state()).toBe(before)

    session.addRoom('E')
    expect(calls).toBeGreaterThan(0)
    expect(session.state()).not.toBe(before)

    unsubscribe()
    const seen = calls
    session.addRoom('S')
    expect(calls).toBe(seen)

    let afterDispose = 0
    session.subscribe(() => {
      afterDispose += 1
    })
    session.dispose()
    session.addRoom('W')
    expect(afterDispose).toBe(0)
  })
})

describe('editing the selected room', () => {
  it('applies a command to the selected room', async () => {
    const { session } = await setup()

    const changed = session.edit('Edit room title', (dungeon, roomId) =>
      updateRoom(dungeon, roomId, { title: 'Crossroads' }),
    )

    expect(changed).toBe(true)
    expect(session.state().dungeon.rooms['d-2']?.title).toBe('Crossroads')
    expect(session.state().undoLabel).toBe('Edit room title')
  })

  it('merges a run of edits with the same key into one undo step, and keeps different keys apart', async () => {
    const { session } = await setup()
    for (const title of ['A', 'Ab', 'Abc']) {
      session.edit('Edit room title', (d, id) => updateRoom(d, id, { title }), {
        coalesceKey: 'room-title',
      })
    }
    session.edit('Edit room description', (d, id) => updateRoom(d, id, { description: 'Damp.' }), {
      coalesceKey: 'room-description',
    })

    session.undo()
    expect(session.state().dungeon.rooms['d-2']).toMatchObject({ title: 'Abc', description: '' })

    session.undo()
    expect(session.state().dungeon.rooms['d-2']?.title).toBe('')
    expect(session.state().canUndo).toBe(false)
  })

  it('records nothing when the command changes nothing', async () => {
    const { session } = await setup()

    const changed = session.edit('Edit room title', (d, id) => updateRoom(d, id, { title: '' }))

    expect(changed).toBe(false)
    expect(session.state().canUndo).toBe(false)
  })

  it('announces and drops a change the command refuses, and lets other errors through', async () => {
    const { session, spoken } = await setup()

    const changed = session.edit('Break', () => {
      throw new RangeError('Nope')
    })

    expect(changed).toBe(false)
    expect(spoken.at(-1)).toEqual(['That change could not be made. Nope', 'assertive'])
    expect(() =>
      session.edit('Crash', () => {
        throw new Error('Bug')
      }),
    ).toThrow('Bug')
  })

  it('announces after an edit when asked to', async () => {
    const { session, spoken } = await setup()

    session.edit('Make room dark', (d, id) => updateRoom(d, id, { dark: true }), {
      announce: 'Made the room dark.',
    })

    expect(spoken.at(-1)?.[0]).toBe('Made the room dark.')
  })
})

describe('changing the room number', () => {
  it('swaps numbers, and offers to undo when the entrance changes', async () => {
    const { session, notices } = await setup()
    session.addRoom('E')

    const outcome = session.setRoomNumber(1)

    expect(outcome.kind).toBe('moved')
    expect(session.state().dungeon.roomOrder[0]).toBe('n-1')
    expect(notices.at(-1)?.message).toContain('is now the entrance')
    expect(notices.at(-1)?.action?.label).toBe('Undo')

    notices.at(-1)?.action?.run()

    expect(session.state().dungeon.roomOrder[0]).toBe('d-2')
  })

  it('limits a number above the room count, and says so', async () => {
    const { session, notices } = await setup()
    session.addRoom('E')
    session.selectEntrance()

    const outcome = session.setRoomNumber(9)

    expect(outcome).toMatchObject({ kind: 'moved', number: 2, clamped: true })
    expect(notices.at(-1)?.message).toContain('There are only 2 rooms')
  })

  it('rejects a number that is not a whole number of at least 1, and ignores the number it already has', async () => {
    const { session, spoken } = await setup()
    session.addRoom('E')

    expect(session.setRoomNumber(0).kind).toBe('rejected')
    expect(spoken.at(-1)).toEqual([
      'A room number must be a whole number of at least 1.',
      'assertive',
    ])

    const before = session.state().undoLabel
    expect(session.setRoomNumber(2).kind).toBe('unchanged')
    expect(session.state().undoLabel).toBe(before)
  })
})
