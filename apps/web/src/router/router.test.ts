import { describe, expect, it } from 'vitest'
import { createRouter, type LocationPort } from './router.ts'

/**
 * Creates a fake address that fires its change listeners as soon as it is set, which is stricter
 * than a real browser, because the router then sees every change twice.
 *
 * @param initial The starting hash.
 * @returns The location, a way to change it from outside as the back button does, and the hashes set so far.
 */
function createFakeLocation(initial = '') {
  let hash = initial
  const listeners = new Set<() => void>()
  const sets: string[] = []
  const fire = (): void => {
    for (const listener of [...listeners]) listener()
  }
  const location: LocationPort = {
    getHash: () => hash,
    setHash: (next) => {
      hash = next
      sets.push(next)
      fire()
    },
    onChange: (listener) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
  }
  return {
    location,
    sets,
    listenerCount: () => listeners.size,
    change: (next: string): void => {
      hash = next
      fire()
    },
  }
}

describe('createRouter', () => {
  it('starts on the page the address names', () => {
    expect(createRouter(createFakeLocation('#/settings').location).current()).toEqual({
      name: 'settings',
    })
    expect(createRouter(createFakeLocation('').location).current()).toEqual({ name: 'library' })
  })

  it('goes to a page by setting the address, and tells listeners once', () => {
    const fake = createFakeLocation()
    const router = createRouter(fake.location)
    let calls = 0
    router.subscribe(() => {
      calls += 1
    })

    router.navigate({ name: 'templates' })

    expect(router.current()).toEqual({ name: 'templates' })
    expect(fake.sets).toEqual(['#/templates'])
    expect(calls).toBe(1)
  })

  it('does nothing when asked to go to the page that is already showing', () => {
    const fake = createFakeLocation('#/settings')
    const router = createRouter(fake.location)
    let calls = 0
    router.subscribe(() => {
      calls += 1
    })

    router.navigate({ name: 'settings' })

    expect(fake.sets).toEqual([])
    expect(calls).toBe(0)
  })

  it('follows changes made from outside, such as the back button, and ignores a change to the same page', () => {
    const fake = createFakeLocation('#/settings')
    const router = createRouter(fake.location)
    let calls = 0
    router.subscribe(() => {
      calls += 1
    })

    fake.change('#/templates')
    expect(router.current()).toEqual({ name: 'templates' })
    expect(calls).toBe(1)

    fake.change('#/templates/')
    expect(calls).toBe(1)
  })

  it('stops telling a listener after it unsubscribes, and stops following the address when disposed', () => {
    const fake = createFakeLocation()
    const router = createRouter(fake.location)
    let calls = 0
    const unsubscribe = router.subscribe(() => {
      calls += 1
    })

    router.navigate({ name: 'settings' })
    unsubscribe()
    router.navigate({ name: 'templates' })
    expect(calls).toBe(1)

    router.dispose()
    expect(fake.listenerCount()).toBe(0)
    fake.change('#/design')
    expect(router.current()).toEqual({ name: 'templates' })
  })

  it('encodes awkward IDs in the address it sets', () => {
    const fake = createFakeLocation()
    const router = createRouter(fake.location)

    router.navigate({ name: 'editor', dungeonId: 'a/b', roomId: 'x y' })

    expect(fake.sets).toEqual(['#/d/a%2Fb/r/x%20y'])
    expect(router.current()).toEqual({ name: 'editor', dungeonId: 'a/b', roomId: 'x y' })
  })
})
