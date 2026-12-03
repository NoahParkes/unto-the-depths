/**
 * Throws unless a value is a valid position in a list.
 *
 * @param items The list.
 * @param index The position to check.
 * @param allowEnd Whether the position just past the last item is also valid, as when inserting.
 * @throws {RangeError} If the position is not a whole number within the list.
 */
function assertIndex(items: readonly unknown[], index: number, allowEnd = false): void {
  const last = allowEnd ? items.length : items.length - 1
  if (!Number.isInteger(index) || index < 0 || index > last) {
    throw new RangeError(`Index ${index} is outside a list of ${items.length} items`)
  }
}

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
  assertIndex(items, indexA)
  assertIndex(items, indexB)
  const swapped = [...items]
  // Both indexes were checked above, so the assertions only satisfy noUncheckedIndexedAccess.
  swapped[indexA] = items[indexB] as T
  swapped[indexB] = items[indexA] as T
  return swapped
}

/**
 * Returns a copy of a list with an item inserted. The original list is not modified.
 *
 * @param items The list to copy.
 * @param index The position the new item will have, from 0 to the list length inclusive.
 * @param item The item to insert.
 * @returns A new list containing the item at that position.
 * @throws {RangeError} If the position is not a whole number from 0 to the list length.
 */
export function insertAt<T>(items: readonly T[], index: number, item: T): T[] {
  assertIndex(items, index, true)
  return [...items.slice(0, index), item, ...items.slice(index)]
}

/**
 * Returns a copy of a list without one item. The original list is not modified.
 *
 * @param items The list to copy.
 * @param index The position of the item to remove.
 * @returns A new list without that item.
 * @throws {RangeError} If the position is not a valid index of the list.
 */
export function removeAt<T>(items: readonly T[], index: number): T[] {
  assertIndex(items, index)
  return [...items.slice(0, index), ...items.slice(index + 1)]
}

/**
 * Returns a copy of a list with one item replaced. The original list is not modified.
 *
 * @param items The list to copy.
 * @param index The position of the item to replace.
 * @param item The replacement.
 * @returns A new list with the replacement at that position.
 * @throws {RangeError} If the position is not a valid index of the list.
 */
export function replaceAt<T>(items: readonly T[], index: number, item: T): T[] {
  assertIndex(items, index)
  return items.map((existing, position) => (position === index ? item : existing))
}

/**
 * Returns a copy of a list with one item moved to a new position, shifting the items in between.
 * The original list is not modified.
 *
 * @param items The list to copy.
 * @param from The current position of the item.
 * @param to The position the item should have in the result.
 * @returns A new list with the item at its new position.
 * @throws {RangeError} If either position is not a valid index of the list.
 */
export function moveItem<T>(items: readonly T[], from: number, to: number): T[] {
  assertIndex(items, from)
  assertIndex(items, to)
  // The position was checked above, so the assertion only satisfies noUncheckedIndexedAccess.
  return insertAt(removeAt(items, from), to, items[from] as T)
}
