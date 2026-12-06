import { parseHash, routeToHash, type Route } from './routes.ts'

/**
 * The part of the browser's address handling that the router needs, so tests can stand in for it.
 */
export interface LocationPort {
  /**
   * Reads the hash of the current address.
   *
   * @returns The hash, such as `#/settings`, or an empty string.
   */
  getHash(): string

  /**
   * Changes the hash of the current address, which adds an entry to the history.
   *
   * @param hash The new hash.
   */
  setHash(hash: string): void

  /**
   * Asks to be told whenever the address changes, including through the back and forward buttons.
   *
   * @param listener Called after each change.
   * @returns A function that stops the notifications.
   */
  onChange(listener: () => void): () => void
}

/**
 * Tracks which page is showing.
 */
export interface Router {
  /**
   * Reads the page that is showing.
   *
   * @returns The page. The same object is returned until the page changes.
   */
  current(): Route

  /**
   * Goes to a page, adding it to the history. Nothing happens if it is already showing.
   *
   * @param route The page.
   */
  navigate(route: Route): void

  /**
   * Asks to be told whenever the page changes.
   *
   * @param listener Called after each change.
   * @returns A function that stops the notifications.
   */
  subscribe(listener: () => void): () => void

  /**
   * Stops listening to the address. The router keeps its last page but no longer follows changes.
   */
  dispose(): void
}

/**
 * Creates a router that follows the address.
 *
 * @param location Where the address comes from and goes to.
 * @returns The router.
 */
export function createRouter(location: LocationPort): Router {
  let current = parseHash(location.getHash())
  const listeners = new Set<() => void>()

  /**
   * Reads the address again, and tells listeners if it is a different page.
   */
  function sync(): void {
    const next = parseHash(location.getHash())
    if (routeToHash(next) === routeToHash(current)) return
    current = next
    for (const listener of [...listeners]) listener()
  }

  const stopListening = location.onChange(sync)

  return {
    /**
     * Reads the page that is showing.
     *
     * @returns The page.
     */
    current() {
      return current
    },

    /**
     * Goes to a page.
     *
     * @param route The page.
     */
    navigate(route) {
      const hash = routeToHash(route)
      if (hash === routeToHash(current)) return
      location.setHash(hash)
      sync()
    },

    /**
     * Asks to be told about changes.
     *
     * @param listener Called after each change.
     * @returns A function that stops the notifications.
     */
    subscribe(listener) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },

    /**
     * Stops listening to the address.
     */
    dispose() {
      stopListening()
    },
  }
}
