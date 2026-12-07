/**
 * The name of the app, shown in the header and the page title.
 */
export const APP_NAME = 'Unto the Depths'

/**
 * A page of the app, as read from the address.
 *
 * - `library`: the person's dungeons.
 * - `templates`: the example dungeons.
 * - `settings`: the settings page.
 * - `design`: a development preview of the design tokens and shell parts.
 * - `editor`: one dungeon, and optionally one of its rooms. The room is undefined when no room is chosen.
 * - `not-found`: an address that is not a page. `path` is the address without its leading and trailing slashes.
 * - `print`: a dungeon laid out for printing or saving as a PDF.
 */
export type Route =
  | { readonly name: 'library' }
  | { readonly name: 'templates' }
  | { readonly name: 'settings' }
  | { readonly name: 'design' }
  | { readonly name: 'editor'; readonly dungeonId: string; readonly roomId: string | undefined }
  | { readonly name: 'print'; readonly dungeonId: string }
  | { readonly name: 'not-found'; readonly path: string }

/**
 * The name of a kind of page.
 */
export type RouteName = Route['name']

/**
 * The pages that are a single fixed word.
 */
const FIXED_ROUTES = new Map<string, Route>([
  ['templates', { name: 'templates' }],
  ['settings', { name: 'settings' }],
  ['design', { name: 'design' }],
])

/**
 * The headings of the pages, which are also used in the document title.
 */
const ROUTE_TITLES: Readonly<Record<RouteName, string>> = {
  library: 'Library',
  templates: 'Example dungeons',
  settings: 'Settings',
  design: 'Design preview',
  editor: 'Editor',
  print: 'Print view',
  'not-found': 'Page not found',
}

/**
 * Decodes one part of an address.
 *
 * @param segment The part, possibly percent-encoded.
 * @returns The decoded text, or undefined if it is empty or not validly encoded.
 */
function decodeSegment(segment: string): string | undefined {
  try {
    const decoded = decodeURIComponent(segment)
    return decoded === '' ? undefined : decoded
  } catch {
    return undefined
  }
}

/**
 * Reads the page from the part of the address after the `#`. Leading and trailing slashes and any
 * query text are ignored, and anything that is not a page is `not-found`. It never throws.
 *
 * @param hash The hash of the address, such as `#/d/abc/r/r1`. A missing `#` is tolerated.
 * @returns The page.
 */
export function parseHash(hash: string): Route {
  const path = (hash.replace(/^#/, '').split('?')[0] ?? '').replace(/^\/+/, '').replace(/\/+$/, '')
  if (path === '') return { name: 'library' }

  const fixed = FIXED_ROUTES.get(path)
  if (fixed !== undefined) return fixed

  const segments = path.split('/')
  const [first, second, third, fourth] = segments
  if (first === 'd' && second !== undefined) {
    const dungeonId = decodeSegment(second)
    if (dungeonId !== undefined) {
      if (segments.length === 2) return { name: 'editor', dungeonId, roomId: undefined }
      if (segments.length === 3 && third === 'print') return { name: 'print', dungeonId }
      if (segments.length === 4 && third === 'r' && fourth !== undefined) {
        const roomId = decodeSegment(fourth)
        if (roomId !== undefined) return { name: 'editor', dungeonId, roomId }
      }
    }
  }
  return { name: 'not-found', path }
}

/**
 * Writes the address for a page. Reading it back with {@link parseHash} gives an equal page.
 *
 * @param route The page.
 * @returns The hash, such as `#/settings`.
 */
export function routeToHash(route: Route): string {
  switch (route.name) {
    case 'library':
      return '#/'
    case 'templates':
      return '#/templates'
    case 'settings':
      return '#/settings'
    case 'design':
      return '#/design'
    case 'editor': {
      const base = `#/d/${encodeURIComponent(route.dungeonId)}`
      return route.roomId === undefined ? base : `${base}/r/${encodeURIComponent(route.roomId)}`
    }
    case 'print':
      return `#/d/${encodeURIComponent(route.dungeonId)}/print`
    case 'not-found':
      return `#/${route.path}`
  }
}

/**
 * Gives the heading of a page.
 *
 * @param route The page.
 * @returns The heading, such as `Settings`.
 */
export function routeTitle(route: Route): string {
  return ROUTE_TITLES[route.name]
}

/**
 * Gives the text for the browser's title for a page, which is what a screen reader reads when
 * switching windows and what appears in history and bookmarks.
 *
 * @param route The page.
 * @returns The title, such as `Settings | Unto the Depths`.
 */
export function pageTitle(route: Route): string {
  return `${routeTitle(route)} | ${APP_NAME}`
}
