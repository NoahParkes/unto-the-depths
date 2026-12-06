/**
 * A value that components can read reactively.
 *
 * @argument current The latest value. Reading it inside a component or an effect makes that code run again when the value changes.
 */
export interface Reactive<T> {
  readonly current: T
}

/**
 * Makes a framework-free store readable from components. The value is read again whenever the store
 * says it changed. This is meant for stores that last as long as the page, so it never unsubscribes.
 *
 * @param read Reads the store's current value.
 * @param subscribe Asks the store to call the given function after each change.
 * @returns An object whose `current` property is always the latest value.
 */
export function reactive<T>(
  read: () => T,
  subscribe: (notify: () => void) => unknown,
): Reactive<T> {
  let value = $state.raw(read())
  subscribe(() => {
    value = read()
  })
  return {
    get current() {
      return value
    },
  }
}
