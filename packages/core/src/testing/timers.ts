import type { TimerPort } from '../library/timers'
import type { TestClock } from './contract'

/**
 * Timers driven by hand, for tests.
 *
 * @argument advance Moves time forward, running every timer that falls due along the way in order
 * of time. The clock is moved to each timer's moment before it runs, and timers that callbacks set
 * are run too if they fall inside the advance.
 * @argument pending How many timers are waiting.
 */
export interface FakeTimers extends TimerPort {
  readonly advance: (milliseconds: number) => void
  readonly pending: () => number
}

/**
 * A timer waiting to run.
 *
 * @argument id A number that identifies it and orders timers set for the same moment.
 * @argument due When it should run, on the clock's timeline.
 * @argument callback What to run.
 */
interface Entry {
  readonly id: number
  readonly due: number
  readonly callback: () => void
}

/**
 * Creates timers that only run when told to, using a test clock for the current time.
 *
 * @param clock The clock to read and move.
 * @returns The fake timers.
 */
export function createFakeTimers(clock: TestClock): FakeTimers {
  const entries = new Map<number, Entry>()
  let nextId = 1

  /**
   * Finds the timer that should run next within a time limit.
   *
   * @param limit The latest moment to consider.
   * @returns The earliest due timer, or undefined if none is due by then.
   */
  function nextDue(limit: number): Entry | undefined {
    return [...entries.values()]
      .filter((entry) => entry.due <= limit)
      .sort((a, b) => a.due - b.due || a.id - b.id)[0]
  }

  return {
    set(callback, delayMs) {
      const id = nextId++
      entries.set(id, { id, due: clock.now() + delayMs, callback })
      return id
    },
    clear(handle) {
      if (typeof handle === 'number') entries.delete(handle)
    },
    advance(milliseconds) {
      const target = clock.now() + milliseconds
      for (let next = nextDue(target); next !== undefined; next = nextDue(target)) {
        entries.delete(next.id)
        clock.advance(Math.max(0, next.due - clock.now()))
        next.callback()
      }
      clock.advance(Math.max(0, target - clock.now()))
    },
    pending: () => entries.size,
  }
}
