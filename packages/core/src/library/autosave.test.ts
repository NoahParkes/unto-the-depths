import { describe, expect, it } from 'vitest'
import { settle } from '../testing/async'
import { createTestClock, makeDungeon } from '../testing/contract'
import { createControlledStore } from '../testing/controlledStore'
import type { Dungeon } from '../schema/dungeon'
import { createFakeTimers } from '../testing/timers'
import {
  DEFAULT_DEBOUNCE_MS,
  DEFAULT_MAX_WAIT_MS,
  DEFAULT_RETRY_MS,
  createAutosave,
  type AutosaveOptions,
  type SaveStatus,
} from './autosave'
import { createLibraryStore } from './libraryStore'
import { createMemoryBackend } from './memoryBackend'
import { StoreError } from './store'

/**
 * Builds a version of the test dungeon with a given title. A new object is returned every time, so
 * each one counts as a different version.
 *
 * @param title The title to give it.
 * @returns A valid dungeon with the ID `a`.
 */
function edit(title: string): Dungeon {
  return makeDungeon('a', title)
}

/**
 * Builds everything a test needs: a real in-memory store holding the dungeon `a` at revision 1, a
 * controlled wrapper around it, fake timers and a scheduler that records every status it reports.
 *
 * @param options Timing options to override.
 * @returns The parts of the harness.
 */
async function createHarness(
  options: Partial<Pick<AutosaveOptions, 'debounceMs' | 'maxWaitMs' | 'retryMs'>> = {},
) {
  const clock = createTestClock()
  const timers = createFakeTimers(clock)
  const inner = createLibraryStore(createMemoryBackend(), clock.now)
  const controlled = createControlledStore(inner)
  const record = await inner.create(makeDungeon('a', 'Base'))
  const statuses: SaveStatus[] = []
  const autosave = createAutosave({
    store: controlled.store,
    id: 'a',
    record,
    timers,
    now: clock.now,
    onStatus: (status) => statuses.push(status),
    ...options,
  })
  return { clock, timers, inner, controlled, record, statuses, autosave }
}

describe('createAutosave', () => {
  it('starts saved, with nothing scheduled', async () => {
    const { autosave, timers, statuses } = await createHarness()
    expect(autosave.status()).toEqual({ kind: 'saved', revision: 1 })
    expect(timers.pending()).toBe(0)
    expect(statuses).toEqual([])
  })

  it('waits for the debounce time, then saves and reports each step', async () => {
    const { autosave, controlled, timers, inner, statuses } = await createHarness()

    autosave.schedule(edit('One'))
    expect(autosave.status()).toEqual({ kind: 'pending', revision: 1 })

    timers.advance(DEFAULT_DEBOUNCE_MS - 1)
    await settle()
    expect(controlled.calls).toHaveLength(0)

    timers.advance(1)
    await settle()
    expect(controlled.calls).toHaveLength(1)
    expect((await inner.load('a')).dungeon.title).toBe('One')
    expect(autosave.status()).toEqual({ kind: 'saved', revision: 2 })
    expect(statuses).toEqual([
      { kind: 'pending', revision: 1 },
      { kind: 'saving', revision: 1 },
      { kind: 'saved', revision: 2 },
    ])
  })

  it('restarts the wait with every edit, and saves only the latest version', async () => {
    const { autosave, controlled, timers } = await createHarness()

    autosave.schedule(edit('One'))
    timers.advance(500)
    autosave.schedule(edit('Two'))
    timers.advance(500)
    await settle()
    expect(controlled.calls).toHaveLength(0)

    timers.advance(300)
    await settle()
    expect(controlled.calls).toHaveLength(1)
    expect(controlled.calls[0]?.dungeon.title).toBe('Two')
  })

  it('saves within the maximum wait even when editing never pauses', async () => {
    const { autosave, controlled, timers } = await createHarness()

    for (let index = 0; index < 10; index++) {
      autosave.schedule(edit(`Edit ${index}`))
      timers.advance(500)
      await settle()
      if (index < 9) expect(controlled.calls).toHaveLength(0)
    }

    expect(controlled.calls).toHaveLength(1)
    expect(controlled.calls[0]?.dungeon.title).toBe('Edit 9')
  })

  it('does not extend the wait when told about the same version again', async () => {
    const { autosave, controlled, timers, statuses } = await createHarness()
    const version = edit('One')

    autosave.schedule(version)
    timers.advance(500)
    autosave.schedule(version)
    timers.advance(300)
    await settle()

    expect(controlled.calls).toHaveLength(1)
    expect(statuses[0]).toEqual({ kind: 'pending', revision: 1 })
  })

  it('keeps edits made during a save and saves them afterwards, one save at a time', async () => {
    const { autosave, controlled, timers, inner } = await createHarness()
    controlled.hold()

    autosave.schedule(edit('One'))
    timers.advance(DEFAULT_DEBOUNCE_MS)
    await settle()
    expect(controlled.calls).toHaveLength(1)

    autosave.schedule(edit('Two'))
    expect(autosave.status()).toEqual({ kind: 'saving', revision: 1 })
    timers.advance(DEFAULT_DEBOUNCE_MS)
    await settle()
    expect(controlled.calls).toHaveLength(1)

    controlled.release()
    await settle()
    expect(autosave.status()).toEqual({ kind: 'pending', revision: 2 })

    timers.advance(DEFAULT_DEBOUNCE_MS)
    await settle()
    expect(controlled.calls).toHaveLength(2)
    expect(controlled.calls[1]).toMatchObject({ baseRevision: 2 })
    expect((await inner.load('a')).dungeon.title).toBe('Two')
    expect(autosave.status()).toEqual({ kind: 'saved', revision: 3 })
  })

  it('cancels the pending save when the dungeon goes back to the saved version', async () => {
    const { autosave, controlled, timers, record } = await createHarness()

    autosave.schedule(edit('One'))
    autosave.schedule(record.dungeon)

    expect(autosave.status()).toEqual({ kind: 'saved', revision: 1 })
    expect(timers.pending()).toBe(0)
    timers.advance(DEFAULT_MAX_WAIT_MS)
    await settle()
    expect(controlled.calls).toHaveLength(0)
  })

  it('saves immediately when flushed, cancelling the wait', async () => {
    const { autosave, controlled, timers, inner } = await createHarness()

    autosave.schedule(edit('One'))
    await autosave.flush()

    expect(controlled.calls).toHaveLength(1)
    expect(timers.pending()).toBe(0)
    expect((await inner.load('a')).dungeon.title).toBe('One')
    expect(autosave.status()).toEqual({ kind: 'saved', revision: 2 })
  })

  it('does nothing when flushed with nothing to save', async () => {
    const { autosave, controlled, statuses } = await createHarness()
    await autosave.flush()
    expect(controlled.calls).toHaveLength(0)
    expect(statuses).toEqual([])
  })

  it('waits for a save in progress when flushed, then saves what came after it', async () => {
    const { autosave, controlled, timers, inner } = await createHarness()
    controlled.hold()
    autosave.schedule(edit('One'))
    timers.advance(DEFAULT_DEBOUNCE_MS)
    await settle()
    autosave.schedule(edit('Two'))

    const flushed = autosave.flush()
    controlled.release()
    await flushed

    expect(controlled.calls).toHaveLength(2)
    expect((await inner.load('a')).dungeon.title).toBe('Two')
    expect(autosave.status()).toEqual({ kind: 'saved', revision: 3 })
  })

  it('stops autosaving on a conflict, while keeping the latest edits', async () => {
    const { autosave, controlled, timers, inner } = await createHarness()
    await inner.save('a', makeDungeon('a', 'Theirs'), 1)

    autosave.schedule(edit('Mine'))
    timers.advance(DEFAULT_DEBOUNCE_MS)
    await settle()
    expect(autosave.status()).toEqual({ kind: 'conflict', revision: 1, currentRevision: 2 })

    autosave.schedule(edit('Mine again'))
    timers.advance(DEFAULT_MAX_WAIT_MS)
    await settle()
    expect(controlled.calls).toHaveLength(1)
    expect(timers.pending()).toBe(0)
    expect((await inner.load('a')).dungeon.title).toBe('Theirs')
  })

  it('saves the latest edits on top of the stored version when asked to keep them', async () => {
    const { autosave, controlled, timers, inner } = await createHarness()
    await inner.save('a', makeDungeon('a', 'Theirs'), 1)
    autosave.schedule(edit('Mine'))
    timers.advance(DEFAULT_DEBOUNCE_MS)
    await settle()
    autosave.schedule(edit('Mine again'))

    await autosave.keepMine()

    expect(controlled.calls).toHaveLength(2)
    expect(controlled.calls[1]).toMatchObject({ baseRevision: 2 })
    expect((await inner.load('a')).dungeon.title).toBe('Mine again')
    expect(autosave.status()).toEqual({ kind: 'saved', revision: 3 })
  })

  it('discards unsaved edits and continues from the stored version when it is adopted', async () => {
    const { autosave, controlled, timers, inner } = await createHarness()
    await inner.save('a', makeDungeon('a', 'Theirs'), 1)
    autosave.schedule(edit('Mine'))
    timers.advance(DEFAULT_DEBOUNCE_MS)
    await settle()

    autosave.acceptStored(await inner.load('a'))

    expect(autosave.status()).toEqual({ kind: 'saved', revision: 2 })
    timers.advance(DEFAULT_MAX_WAIT_MS)
    await settle()
    expect(controlled.calls).toHaveLength(1)

    autosave.schedule(edit('Later'))
    await autosave.flush()
    expect(controlled.calls[1]).toMatchObject({ baseRevision: 2 })
    expect((await inner.load('a')).dungeon.title).toBe('Later')
  })

  it('retries an unexpected failure automatically, keeping the change', async () => {
    const { autosave, controlled, timers, inner } = await createHarness()
    controlled.failNext(new Error('Disk full'))

    autosave.schedule(edit('One'))
    timers.advance(DEFAULT_DEBOUNCE_MS)
    await settle()
    expect(autosave.status()).toEqual({
      kind: 'error',
      revision: 1,
      message: 'Saving failed: Disk full',
      retryable: true,
    })
    expect(timers.pending()).toBe(1)

    timers.advance(DEFAULT_RETRY_MS)
    await settle()
    expect(controlled.calls).toHaveLength(2)
    expect(controlled.calls[1]).toMatchObject({ baseRevision: 1 })
    expect((await inner.load('a')).dungeon.title).toBe('One')
    expect(autosave.status()).toEqual({ kind: 'saved', revision: 2 })
  })

  it('waits twice as long before each further retry', async () => {
    const { autosave, controlled, timers } = await createHarness()
    controlled.failNext(new Error('first'))
    controlled.failNext(new Error('second'))

    autosave.schedule(edit('One'))
    timers.advance(DEFAULT_DEBOUNCE_MS)
    await settle()

    timers.advance(DEFAULT_RETRY_MS - 1)
    await settle()
    expect(controlled.calls).toHaveLength(1)
    timers.advance(1)
    await settle()
    expect(controlled.calls).toHaveLength(2)

    timers.advance(DEFAULT_RETRY_MS * 2 - 1)
    await settle()
    expect(controlled.calls).toHaveLength(2)
    timers.advance(1)
    await settle()
    expect(controlled.calls).toHaveLength(3)
    expect(autosave.status()).toEqual({ kind: 'saved', revision: 2 })
  })

  it('does not retry a failure the store reports as a rule, until asked to', async () => {
    const { autosave, controlled, timers } = await createHarness()
    controlled.failNext(new StoreError('invalid', 'Something is wrong with this dungeon.'))

    autosave.schedule(edit('One'))
    timers.advance(DEFAULT_DEBOUNCE_MS)
    await settle()
    expect(autosave.status()).toEqual({
      kind: 'error',
      revision: 1,
      message: 'Something is wrong with this dungeon.',
      retryable: false,
    })
    expect(timers.pending()).toBe(0)
    timers.advance(DEFAULT_MAX_WAIT_MS)
    await settle()
    expect(controlled.calls).toHaveLength(1)

    await autosave.retry()
    expect(controlled.calls).toHaveLength(2)
    expect(autosave.status()).toEqual({ kind: 'saved', revision: 2 })
  })

  it('stops everything when disposed', async () => {
    const { autosave, controlled, timers, statuses } = await createHarness()
    autosave.schedule(edit('One'))
    const reported = statuses.length

    autosave.dispose()
    timers.advance(DEFAULT_MAX_WAIT_MS)
    await settle()
    autosave.schedule(edit('Two'))

    expect(controlled.calls).toHaveLength(0)
    expect(timers.pending()).toBe(0)
    expect(statuses).toHaveLength(reported)
  })

  it('rejects durations that are negative or not finite', async () => {
    await expect(createHarness({ debounceMs: -1 })).rejects.toThrow(RangeError)
    await expect(createHarness({ maxWaitMs: Number.NaN })).rejects.toThrow(RangeError)
    await expect(createHarness({ maxWaitMs: Number.POSITIVE_INFINITY })).rejects.toThrow(RangeError)
    await expect(createHarness({ retryMs: -5 })).rejects.toThrow(RangeError)
  })

  it('ignores a save that finishes after its result was replaced by adopting a stored record', async () => {
    const { autosave, controlled, timers, record } = await createHarness()
    controlled.hold()
    autosave.schedule(edit('One'))
    timers.advance(DEFAULT_DEBOUNCE_MS)
    await settle()

    autosave.acceptStored({ ...record, revision: 5 })
    controlled.release()
    await settle()

    expect(autosave.status()).toEqual({ kind: 'saved', revision: 5 })
  })
})
