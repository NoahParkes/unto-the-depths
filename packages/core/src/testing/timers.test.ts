import { describe, expect, it } from 'vitest'
import { createTestClock } from './contract'
import { createFakeTimers } from './timers'

describe('createFakeTimers', () => {
  it('runs due timers in order of time, moving the clock to each one, and leaves later ones waiting', () => {
    const clock = createTestClock(0)
    const timers = createFakeTimers(clock)
    const log: string[] = []
    timers.set(() => log.push(`b@${clock.now()}`), 20)
    timers.set(() => log.push(`a@${clock.now()}`), 10)
    timers.set(() => log.push('late'), 100)

    timers.advance(50)

    expect(log).toEqual(['a@10', 'b@20'])
    expect(clock.now()).toBe(50)
    expect(timers.pending()).toBe(1)
  })

  it('does not run a timer that was cleared, and ignores handles it does not know', () => {
    const timers = createFakeTimers(createTestClock(0))
    let ran = false
    const handle = timers.set(() => {
      ran = true
    }, 10)
    timers.clear(handle)
    timers.clear('unknown')
    timers.advance(100)
    expect(ran).toBe(false)
    expect(timers.pending()).toBe(0)
  })

  it('runs a timer set by a callback when it falls inside the same advance', () => {
    const clock = createTestClock(0)
    const timers = createFakeTimers(clock)
    const log: number[] = []
    timers.set(() => {
      log.push(clock.now())
      timers.set(() => log.push(clock.now()), 10)
    }, 10)

    timers.advance(30)

    expect(log).toEqual([10, 20])
    expect(clock.now()).toBe(30)
  })
})
