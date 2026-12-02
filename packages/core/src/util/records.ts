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
