/**
 * Recursively freezes a value in place, so any attempt to modify it throws in strict mode.
 * Tests use this on inputs to prove a function never mutates its arguments.
 *
 * @param value The value to freeze.
 * @returns The same value, now frozen.
 */
export function deepFreeze<T>(value: T): T {
  if (typeof value === 'object' && value !== null && !Object.isFrozen(value)) {
    Object.freeze(value)
    for (const child of Object.values(value)) deepFreeze(child)
  }
  return value
}
