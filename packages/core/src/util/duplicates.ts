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
