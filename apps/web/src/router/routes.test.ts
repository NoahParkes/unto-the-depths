import { describe, expect, it } from 'vitest'
import { APP_NAME, pageTitle, parseHash, routeTitle, routeToHash, type Route } from './routes.ts'

describe('parseHash', () => {
  it('reads the library from an empty, bare or slash-only address', () => {
    for (const hash of ['', '#', '#/', '/', '#//']) {
      expect(parseHash(hash)).toEqual({ name: 'library' })
    }
  })

  it('reads the fixed pages, ignoring trailing slashes and query text', () => {
    expect(parseHash('#/templates')).toEqual({ name: 'templates' })
    expect(parseHash('#/settings/')).toEqual({ name: 'settings' })
    expect(parseHash('#/design?x=1')).toEqual({ name: 'design' })
    expect(parseHash('settings')).toEqual({ name: 'settings' })
  })

  it('reads editor addresses with and without a room', () => {
    expect(parseHash('#/d/abc')).toEqual({ name: 'editor', dungeonId: 'abc', roomId: undefined })
    expect(parseHash('#/d/abc/r/r1')).toEqual({ name: 'editor', dungeonId: 'abc', roomId: 'r1' })
    expect(parseHash('#/d/abc/')).toEqual({ name: 'editor', dungeonId: 'abc', roomId: undefined })
  })

  it('decodes percent-encoded IDs, including slashes and non-ASCII characters', () => {
    expect(parseHash('#/d/a%2Fb/r/%C3%A9')).toEqual({
      name: 'editor',
      dungeonId: 'a/b',
      roomId: 'é',
    })
  })

  it('treats everything else as not found, and keeps the path', () => {
    for (const hash of [
      '#/nope',
      '#/d',
      '#/d/',
      '#/d//r/x',
      '#/d/abc/x',
      '#/d/abc/r',
      '#/d/abc/r/x/extra',
      '#/templates/extra',
      '#/d/%E0%A4%A',
      '#/constructor',
      '#/__proto__',
    ]) {
      expect(parseHash(hash).name).toBe('not-found')
    }
    expect(parseHash('#/nope/deeper/')).toEqual({ name: 'not-found', path: 'nope/deeper' })
  })
})

describe('routeToHash', () => {
  it('writes the address of each page', () => {
    const cases: [Route, string][] = [
      [{ name: 'library' }, '#/'],
      [{ name: 'templates' }, '#/templates'],
      [{ name: 'settings' }, '#/settings'],
      [{ name: 'design' }, '#/design'],
      [{ name: 'editor', dungeonId: 'abc', roomId: undefined }, '#/d/abc'],
      [{ name: 'editor', dungeonId: 'abc', roomId: 'r1' }, '#/d/abc/r/r1'],
      [{ name: 'not-found', path: 'nope' }, '#/nope'],
    ]
    for (const [route, hash] of cases) expect(routeToHash(route)).toBe(hash)
  })

  it('encodes characters that would otherwise change the meaning of the address', () => {
    expect(routeToHash({ name: 'editor', dungeonId: 'a/b c', roomId: undefined })).toBe(
      '#/d/a%2Fb%20c',
    )
    expect(routeToHash({ name: 'editor', dungeonId: '?#', roomId: '100%' })).toBe(
      '#/d/%3F%23/r/100%25',
    )
  })

  it('round trips every page, including IDs full of awkward characters', () => {
    const routes: Route[] = [
      { name: 'library' },
      { name: 'templates' },
      { name: 'settings' },
      { name: 'design' },
      { name: 'not-found', path: 'nope/deeper' },
    ]
    for (const id of ['abc', 'a/b', 'é', '100%', 'x y', '?', '#', '..', 'constructor']) {
      routes.push({ name: 'editor', dungeonId: id, roomId: undefined })
      routes.push({ name: 'editor', dungeonId: 'd', roomId: id })
    }
    for (const route of routes) expect(parseHash(routeToHash(route))).toEqual(route)
  })
})

describe('titles', () => {
  it('give each page a heading, and put the app name after it in the document title', () => {
    expect(routeTitle({ name: 'settings' })).toBe('Settings')
    expect(routeTitle({ name: 'templates' })).toBe('Example dungeons')
    expect(routeTitle({ name: 'not-found', path: 'x' })).toBe('Page not found')
    expect(pageTitle({ name: 'library' })).toBe(`Library | ${APP_NAME}`)
  })
})
