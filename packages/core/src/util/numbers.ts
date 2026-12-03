/**
 * Limits a number to a range. A NaN input is returned unchanged.
 *
 * @param value The number to limit.
 * @param min The lowest allowed value.
 * @param max The highest allowed value, which must not be lower than `min`.
 * @returns The value, or the nearest bound if it lies outside the range.
 */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}
