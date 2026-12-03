/**
 * Looks up a value by key, ignoring properties inherited from `Object`, so keys such as
 * `constructor` are never mistaken for entries. Use this for tables keyed by untrusted IDs.
 *
 * @param record The table to search.
 * @param key The key to look up.
 * @returns The value stored under the key, or undefined if the table has no such own entry.
 */
export function getOwn<T>(record: Readonly<Record<string, T>>, key: string): T | undefined {
  return Object.hasOwn(record, key) ? record[key] : undefined
}

/**
 * Returns a copy of a table without the given keys. When none of the keys is present, the original
 * table is returned as it is, so unchanged tables stay shared between versions of a document.
 *
 * @param record The table to copy.
 * @param keys The keys to leave out.
 * @returns A table without those keys, or the original when nothing was removed.
 */
export function omitKeys<T>(record: Record<string, T>, keys: readonly string[]): Record<string, T> {
  const omitted = new Set(keys)
  const entries = Object.entries(record)
  const kept = entries.filter(([key]) => !omitted.has(key))
  return kept.length === entries.length ? record : Object.fromEntries(kept)
}
