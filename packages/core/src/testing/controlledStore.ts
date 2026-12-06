import type { LibraryStore } from '../library/store'
import type { Dungeon } from '../schema/dungeon'
import type { Id } from '../schema/primitives'

/**
 * One call made to a controlled store's `save`.
 *
 * @argument id The ID the dungeon was saved under.
 * @argument dungeon The dungeon that was saved.
 * @argument baseRevision The revision the save started from.
 */
export interface SaveCall {
  readonly id: Id
  readonly dungeon: Dungeon
  readonly baseRevision: number
}

/**
 * A store wrapper that records saves and lets a test make them fail or wait.
 *
 * @argument store The wrapped store, to give to the code under test.
 * @argument calls Every save made so far, oldest first. The list grows as saves are made.
 * @argument failNext Makes the next save, and each one after it in turn, fail with the given error
 * instead of reaching the real store. Errors are used one per save, in the order they were given.
 * @argument hold Makes saves wait, before doing anything else, until {@link release} is called.
 * @argument release Lets held saves continue.
 */
export interface ControlledStore {
  readonly store: LibraryStore
  readonly calls: readonly SaveCall[]
  readonly failNext: (error: unknown) => void
  readonly hold: () => void
  readonly release: () => void
}

/**
 * Wraps a store so tests can watch saves and make them fail or wait. Everything except `save`
 * goes straight to the wrapped store.
 *
 * @param inner The store to wrap.
 * @returns The wrapper.
 */
export function createControlledStore(inner: LibraryStore): ControlledStore {
  const calls: SaveCall[] = []
  const errors: unknown[] = []
  let gate: { readonly promise: Promise<void>; readonly open: () => void } | undefined

  return {
    store: {
      ...inner,
      async save(id, dungeon, baseRevision) {
        calls.push({ id, dungeon, baseRevision })
        if (gate !== undefined) await gate.promise
        if (errors.length > 0) throw errors.shift()
        return inner.save(id, dungeon, baseRevision)
      },
    },
    calls,
    failNext(error) {
      errors.push(error)
    },
    hold() {
      let open: () => void = () => undefined
      const promise = new Promise<void>((resolve) => {
        open = resolve
      })
      gate = { promise, open }
    },
    release() {
      gate?.open()
      gate = undefined
    },
  }
}
