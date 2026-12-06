import { describe, expect, it } from 'vitest'
import { NAV_ITEMS, isCurrentNavItem } from './navigation.ts'
import { parseHash, routeToHash } from './routes.ts'

describe('NAV_ITEMS', () => {
  it('has unique IDs and labels, and each link goes to a real page', () => {
    expect(new Set(NAV_ITEMS.map((item) => item.id)).size).toBe(NAV_ITEMS.length)
    expect(new Set(NAV_ITEMS.map((item) => item.label)).size).toBe(NAV_ITEMS.length)
    for (const item of NAV_ITEMS) {
      expect(parseHash(routeToHash(item.route))).toEqual(item.route)
      expect(item.route.name).not.toBe('not-found')
    }
  })
})

describe('isCurrentNavItem', () => {
  const find = (id: string) => {
    const item = NAV_ITEMS.find((candidate) => candidate.id === id)
    if (item === undefined) throw new Error(`No navigation item '${id}'`)
    return item
  }

  it('marks the link for the page showing, and the library while a dungeon is open', () => {
    expect(isCurrentNavItem(find('settings'), { name: 'settings' })).toBe(true)
    expect(isCurrentNavItem(find('library'), { name: 'library' })).toBe(true)
    expect(
      isCurrentNavItem(find('library'), { name: 'editor', dungeonId: 'd', roomId: undefined }),
    ).toBe(true)
    expect(isCurrentNavItem(find('templates'), { name: 'templates' })).toBe(true)
  })

  it('marks no link for other pages', () => {
    for (const item of NAV_ITEMS) {
      expect(isCurrentNavItem(item, { name: 'not-found', path: 'x' })).toBe(false)
      expect(isCurrentNavItem(item, { name: 'design' })).toBe(false)
    }
    expect(isCurrentNavItem(find('settings'), { name: 'library' })).toBe(false)
  })
})
