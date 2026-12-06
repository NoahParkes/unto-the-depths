import { createFakeTimers, createTestClock } from '@utd/core/testing'
import { describe, expect, it } from 'vitest'
import { DEFAULT_CLEAR_AFTER_MS, createAnnouncer } from './announcer.ts'

/**
 * Builds an announcer driven by fake timers.
 *
 * @returns The announcer and its timers.
 */
function setup() {
  const timers = createFakeTimers(createTestClock(0))
  return { timers, announcer: createAnnouncer({ timers }) }
}

describe('createAnnouncer', () => {
  it('shows a message in the polite region and clears it after a delay', () => {
    const { timers, announcer } = setup()
    announcer.announce('Saved.')
    expect(announcer.state()).toEqual({ polite: 'Saved.', assertive: '' })

    timers.advance(DEFAULT_CLEAR_AFTER_MS - 1)
    expect(announcer.state().polite).toBe('Saved.')
    timers.advance(1)
    expect(announcer.state().polite).toBe('')
  })

  it('changes the text when a message repeats, so screen readers say it again', () => {
    const { announcer } = setup()
    announcer.announce('Saved.')
    const first = announcer.state().polite
    announcer.announce('Saved.')
    const second = announcer.state().polite
    announcer.announce('Saved.')
    const third = announcer.state().polite

    expect(second).not.toBe(first)
    expect(second.trim()).toBe('Saved.')
    expect(third).toBe(first)
  })

  it('keeps polite and assertive messages apart', () => {
    const { announcer } = setup()
    announcer.announce('Saved.')
    announcer.announce('Could not save.', 'assertive')
    expect(announcer.state()).toEqual({ polite: 'Saved.', assertive: 'Could not save.' })
  })

  it('restarts the delay with each new message in the same region', () => {
    const { timers, announcer } = setup()
    announcer.announce('One')
    timers.advance(3000)
    announcer.announce('Two')
    timers.advance(3000)
    expect(announcer.state().polite.trim()).toBe('Two')

    timers.advance(2000)
    expect(announcer.state().polite).toBe('')
  })

  it('ignores empty and blank messages, and trims the rest', () => {
    const { announcer } = setup()
    announcer.announce('')
    announcer.announce('   ')
    expect(announcer.state()).toEqual({ polite: '', assertive: '' })

    announcer.announce('  Hello  ')
    expect(announcer.state().polite).toBe('Hello')
  })

  it('tells subscribers about every change, including clearing, until they unsubscribe', () => {
    const { timers, announcer } = setup()
    let calls = 0
    const unsubscribe = announcer.subscribe(() => {
      calls += 1
    })

    announcer.announce('One')
    timers.advance(DEFAULT_CLEAR_AFTER_MS)
    expect(calls).toBe(2)

    unsubscribe()
    announcer.announce('Two')
    expect(calls).toBe(2)
  })
})
