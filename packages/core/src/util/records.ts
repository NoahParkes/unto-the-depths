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

/**
 * New values for some fields of an object. A field that is missing or undefined is left unchanged.
 */
export type Patch<T, K extends keyof T = keyof T> = { [P in K]?: T[P] | undefined }

/**
 * Applies a partial update to an object, touching only the listed fields. Fields that are not listed
 * are ignored even if the patch contains them, and a field whose value is undefined or already equal
 * is skipped. When nothing changes, the original object is returned as it is.
 *
 * @param target The object to update. It is not modified.
 * @param patch The new values.
 * @param keys The fields that are allowed to change.
 * @returns A copy with the changes applied, or the original when there are none.
 */
export function applyPatch<T extends object, K extends keyof T>(
  target: T,
  patch: Patch<T, K>,
  keys: readonly K[],
): T {
  const changes: Partial<T> = {}
  for (const key of keys) {
    const value = patch[key] as T[K] | undefined
    if (value !== undefined && value !== target[key]) changes[key] = value
  }
  return Object.keys(changes).length === 0 ? target : { ...target, ...changes }
}
