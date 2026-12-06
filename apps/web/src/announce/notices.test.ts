import { createFakeTimers, createTestClock } from '@utd/core/testing'
import { describe, expect, it } from 'vitest'
import type { Politeness } from './announcer.ts'
import { createNoticeStore, type NoticeStoreOptions } from './notices.ts'

/**
 * Builds a notice store driven by fake timers, which records what it announces.
 *
 * @param options Options to override.
 * @returns The store, its timers and the announcements made.
 */
function setup(options: Partial<Pick<NoticeStoreOptions, 'maxVisible'>> = {}) {
  const timers = createFakeTimers(createTestClock(0))
  const spoken: [string, Politeness][] = []
  const store = createNoticeStore({
    timers,
    announce: (message, politeness) => spoken.push([message, politeness]),
    ...options,
  })
  return { timers, store, spoken }
}

describe('createNoticeStore', () => {
  it('shows notices oldest first, with increasing IDs and the kind info by default', () => {
    const { store } = setup()
    const first = store.show({ message: 'One' })
    const second = store.show({ message: 'Two', kind: 'success' })

    expect(second).toBeGreaterThan(first)
    expect(store.list().map((notice) => [notice.id, notice.kind, notice.message])).toEqual([
      [first, 'info', 'One'],
      [second, 'success', 'Two'],
    ])
  })

  it('announces each notice, urgently for warnings and errors', () => {
    const { store, spoken } = setup()
    store.show({ message: 'Info' })
    store.show({ message: 'Done', kind: 'success' })
    store.show({ message: 'Careful', kind: 'warning' })
    store.show({ message: 'Failed', kind: 'error' })

    expect(spoken).toEqual([
      ['Info', 'polite'],
      ['Done', 'polite'],
      ['Careful', 'assertive'],
      ['Failed', 'assertive'],
    ])
  })

  it('removes a dismissed notice and its timer, and ignores unknown IDs', () => {
    const { store, timers } = setup()
    const id = store.show({ message: 'One', timeoutMs: 1000 })

    store.dismiss(999)
    expect(store.list()).toHaveLength(1)
    store.dismiss(id)

    expect(store.list()).toEqual([])
    expect(timers.pending()).toBe(0)
  })

  it('removes a notice by itself after its timeout, and keeps one without a timeout', () => {
    const { store, timers } = setup()
    store.show({ message: 'Fades', timeoutMs: 1000 })
    const stays = store.show({ message: 'Stays' })

    timers.advance(999)
    expect(store.list()).toHaveLength(2)
    timers.advance(1)
    expect(store.list().map((notice) => notice.id)).toEqual([stays])
    timers.advance(60_000)
    expect(store.list()).toHaveLength(1)
  })

  it('pauses the timeout while held and restarts it in full when released', () => {
    const { store, timers } = setup()
    const id = store.show({ message: 'One', timeoutMs: 1000 })

    timers.advance(600)
    store.hold(id)
    timers.advance(10_000)
    expect(store.list()).toHaveLength(1)

    store.release(id)
    timers.advance(999)
    expect(store.list()).toHaveLength(1)
    timers.advance(1)
    expect(store.list()).toEqual([])
  })

  it('removes the oldest notices when more than the maximum are shown', () => {
    const { store } = setup({ maxVisible: 2 })
    store.show({ message: 'One' })
    store.show({ message: 'Two' })
    store.show({ message: 'Three' })
    expect(store.list().map((notice) => notice.message)).toEqual(['Two', 'Three'])
  })

  it('removes a notice before running its action, and does nothing for others', () => {
    const { store } = setup()
    let runs = 0
    let listedDuringAction: number[] = []
    const id = store.show({
      message: 'Entrance changed.',
      action: {
        label: 'Undo',
        run: () => {
          runs += 1
          listedDuringAction = store.list().map((notice) => notice.id)
        },
      },
    })
    const plain = store.show({ message: 'No action' })

    store.runAction(plain)
    store.runAction(999)
    expect(store.list()).toHaveLength(2)

    store.runAction(id)
    store.runAction(id)

    expect(runs).toBe(1)
    expect(listedDuringAction).toEqual([plain])
    expect(store.list().map((notice) => notice.id)).toEqual([plain])
  })

  it('still removes a notice whose action throws', () => {
    const { store } = setup()
    const id = store.show({
      message: 'Oops',
      action: {
        label: 'Retry',
        run: () => {
          throw new Error('failed')
        },
      },
    })
    expect(() => store.runAction(id)).toThrow('failed')
    expect(store.list()).toEqual([])
  })

  it('rejects a blank message, a bad timeout and a bad maximum', () => {
    const { store } = setup()
    expect(() => store.show({ message: '   ' })).toThrow(RangeError)
    for (const timeoutMs of [-1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => store.show({ message: 'x', timeoutMs })).toThrow(RangeError)
    }
    for (const maxVisible of [0, -1, 1.5]) {
      expect(() => setup({ maxVisible })).toThrow(RangeError)
    }
  })

  it('tells subscribers about each change, until they unsubscribe, and keeps the same list between changes', () => {
    const { store } = setup()
    let calls = 0
    const unsubscribe = store.subscribe(() => {
      calls += 1
    })

    const id = store.show({ message: 'One' })
    const before = store.list()
    expect(store.list()).toBe(before)
    store.dismiss(id)
    expect(calls).toBe(2)
    expect(store.list()).not.toBe(before)

    unsubscribe()
    store.show({ message: 'Two' })
    expect(calls).toBe(2)
  })
})
