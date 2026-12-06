import type { Route, RouteName } from './routes.ts'

/**
 * A link in the main navigation.
 *
 * @argument id A short, stable identifier.
 * @argument label The link's text.
 * @argument route The page it goes to.
 * @argument matches The kinds of page that count as being in this section, so the link is marked as current there.
 */
export interface NavItem {
  readonly id: string
  readonly label: string
  readonly route: Route
  readonly matches: readonly RouteName[]
}

/**
 * The links in the main navigation, in order.
 */
export const NAV_ITEMS: readonly NavItem[] = [
  { id: 'library', label: 'Library', route: { name: 'library' }, matches: ['library', 'editor'] },
  { id: 'templates', label: 'Examples', route: { name: 'templates' }, matches: ['templates'] },
  { id: 'settings', label: 'Settings', route: { name: 'settings' }, matches: ['settings'] },
]

/**
 * Tells whether a navigation link belongs to the page that is showing.
 *
 * @param item The link.
 * @param route The page showing.
 * @returns True if the link should be marked as the current page.
 */
export function isCurrentNavItem(item: NavItem, route: Route): boolean {
  return item.matches.includes(route.name)
}
