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
 * Like {@link Patch}, but a field may also be null, which removes it from the object.
 * Removing a field only keeps an object valid when the field is optional, so callers check the result.
 */
export type ClearablePatch<T, K extends keyof T = keyof T> = { [P in K]?: T[P] | null | undefined }

/**
 * Applies a partial update to an object, touching only the listed fields. Fields that are not listed
 * are ignored even if the patch contains them. A field whose value is undefined or already equal
 * (compared with ===) is skipped, and a field whose value is null is removed. When nothing changes,
 * the original object is returned as it is.
 *
 * The patch is excluded from type inference so the allowed fields are taken from `keys` alone, which
 * lets a patch carry extra fields that are then ignored.
 *
 * @param target The object to update. It is not modified.
 * @param patch The new values.
 * @param keys The fields that are allowed to change.
 * @returns A copy with the changes applied, or the original when there are none.
 */
export function applyPatch<T extends object, K extends keyof T>(
  target: T,
  patch: NoInfer<ClearablePatch<T, K>>,
  keys: readonly K[],
): T {
  const source: ClearablePatch<T, K> = patch
  const changes = new Map<string, unknown>()
  const removals = new Set<string>()

  for (const key of keys) {
    const name = String(key)
    const value = source[key]
    if (value === undefined) continue
    if (value === null) {
      if (Object.hasOwn(target, name)) removals.add(name)
    } else if (value !== target[key]) {
      changes.set(name, value)
    }
  }

  if (changes.size === 0 && removals.size === 0) return target

  const result: Record<string, unknown> = Object.fromEntries(
    Object.entries(target).filter(([name]) => !removals.has(name)),
  )
  for (const [name, value] of changes) result[name] = value
  // The result has the target's fields apart from the changes, which callers confirm with a schema check.
  return result as unknown as T
}

/**
 * Returns whether a value is an object that can be read as a table of fields: not null, not an
 * array and not a function. Untrusted input, such as parsed JSON, is checked with this before its
 * fields are read.
 *
 * @param value The value to test.
 * @returns True if the value is a non-null, non-array object.
 */
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
