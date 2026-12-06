import { routeToHash, type Route } from './routes.ts'

/**
 * Decides whether focus should move to the new page's heading. It should after the person
 * navigates, so a keyboard or screen reader user lands on the new page instead of being left on
 * a link that no longer exists, but not when the page first loads, because then the browser's
 * own starting point, and the skip link, are what people expect.
 *
 * @param previous The page that was showing, or undefined on the first load.
 * @param next The page now showing.
 * @returns True if focus should move to the heading.
 */
export function shouldMoveFocus(previous: Route | undefined, next: Route): boolean {
  if (previous === undefined) return false
  return routeToHash(previous) !== routeToHash(next)
}

/**
 * Moves focus to the heading of the page, which has `tabindex="-1"` so that it can take focus
 * without being added to the tab order, and returns the view to the top.
 *
 * @param root Where to look for the heading. Defaults to the whole document.
 * @returns True if a heading was found and focused.
 */
export function moveFocusToMainHeading(root: ParentNode = document): boolean {
  const heading = root.querySelector<HTMLElement>('main h1')
  if (heading === null) return false
  heading.focus()
  window.scrollTo({ top: 0 })
  return true
}
