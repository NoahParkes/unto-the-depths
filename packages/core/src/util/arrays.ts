/**
 * Returns a copy of a list with two items exchanged. The original list is not modified.
 *
 * @param items The list to copy.
 * @param indexA The position of one item.
 * @param indexB The position of the other item.
 * @returns A new list with the items at the two positions swapped.
 * @throws {RangeError} If either position is not a valid index of the list.
 */
export function swapItems<T>(items: readonly T[], indexA: number, indexB: number): T[] {
  for (const index of [indexA, indexB]) {
    if (!Number.isInteger(index) || index < 0 || index >= items.length) {
      throw new RangeError(`Index ${index} is outside a list of ${items.length} items`)
    }
  }
  const swapped = [...items]
  // Both indexes were checked above, so the assertions only satisfy noUncheckedIndexedAccess.
  swapped[indexA] = items[indexB] as T
  swapped[indexB] = items[indexA] as T
  return swapped
}
