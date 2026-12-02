/**
 * Finds the values that appear more than once in a list.
 *
 * @param items The values to check, compared with strict equality.
 * @returns Each repeated value once, in the order the repeat was first seen.
 */
export function findDuplicates<T>(items: readonly T[]): T[] {
  const seen = new Set<T>()
  const duplicates = new Set<T>()
  for (const item of items) {
    if (seen.has(item)) duplicates.add(item)
    else seen.add(item)
  }
  return [...duplicates]
}

/**
 * Selects the items whose key is shared with at least one other item.
 *
 * @param items The items to check.
 * @param keyOf Produces the key that identifies an item, compared with strict equality.
 * @returns Every item with a repeated key, including the first of each group, in the original order.
 */
export function filterByRepeatedKey<T, K>(items: readonly T[], keyOf: (item: T) => K): T[] {
  const repeated = new Set(findDuplicates(items.map(keyOf)))
  return items.filter((item) => repeated.has(keyOf(item)))
}
