import { describe, expect, it } from 'vitest'
import { pageTitle, parseHash, routeToHash, type Route } from './routes.ts'

describe('the print page address', () => {
  it('is read, with a trailing slash and an encoded ID', () => {
    expect(parseHash('#/d/abc/print')).toEqual({ name: 'print', dungeonId: 'abc' })
    expect(parseHash('#/d/abc/print/')).toEqual({ name: 'print', dungeonId: 'abc' })
    expect(parseHash('#/d/a%2Fb/print')).toEqual({ name: 'print', dungeonId: 'a/b' })
  })

  it('round trips, and does not swallow other three-part addresses', () => {
    const route: Route = { name: 'print', dungeonId: 'a/b c' }
    expect(parseHash(routeToHash(route))).toEqual(route)
    expect(routeToHash(route)).toBe('#/d/a%2Fb%20c/print')
    expect(parseHash('#/d/abc/printer').name).toBe('not-found')
    expect(parseHash('#/d/abc/x').name).toBe('not-found')
  })

  it('has its own title', () => {
    expect(pageTitle({ name: 'print', dungeonId: 'x' })).toBe('Print view | Unto the Depths')
  })
})
