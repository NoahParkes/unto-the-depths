import { DungeonSchema, type Dungeon } from '../schema/dungeon'
import { checkRoomOrder, checkTableKeys, checkUniqueIds, type DungeonCheck } from './checks'
import { createIssue, type IssuePath, type ValidationIssue } from './issue'
import {
  checkPassageAlignment,
  checkPassageBlocked,
  checkPassageDuplicates,
  checkPassageRooms,
  checkReachability,
  checkRoomOverlap,
} from './layoutChecks'

/**
 * Every whole-document check, run in this order once the document matches the schema.
 */
export const DUNGEON_CHECKS: readonly DungeonCheck[] = [
  checkRoomOrder,
  checkTableKeys,
  checkUniqueIds,
  checkPassageRooms,
  checkPassageAlignment,
  checkPassageBlocked,
  checkPassageDuplicates,
  checkRoomOverlap,
  checkReachability,
]

/**
 * The outcome of validating a document.
 * A valid document may still carry warnings. An invalid one lists every issue found.
 */
export type ValidationResult =
  | { readonly ok: true; readonly dungeon: Dungeon; readonly warnings: readonly ValidationIssue[] }
  | { readonly ok: false; readonly issues: readonly ValidationIssue[] }

/**
 * Converts a schema error path into an issue path, turning any symbol keys into text.
 *
 * @param path The path reported by the schema library.
 * @returns The same path made of strings and numbers only.
 */
function toIssuePath(path: readonly PropertyKey[]): IssuePath {
  return path.map((segment) => (typeof segment === 'symbol' ? String(segment) : segment))
}

/**
 * Validates untrusted input as a dungeon document. The input is first checked against the schema,
 * and only a document of the right shape is then examined by the whole-document checks.
 * This function never throws, whatever it is given.
 *
 * @param input The value to validate, such as parsed JSON from an import.
 * @returns The validated dungeon with any warnings, or every issue found.
 */
export function validateDungeon(input: unknown): ValidationResult {
  const parsed = DungeonSchema.safeParse(input)
  if (!parsed.success) {
    const issues = parsed.error.issues.map((issue) =>
      createIssue('schema-invalid', issue.message, toIssuePath(issue.path)),
    )
    return { ok: false, issues }
  }

  const issues = DUNGEON_CHECKS.flatMap((check) => check(parsed.data))
  if (issues.some((issue) => issue.severity === 'error')) return { ok: false, issues }
  return { ok: true, dungeon: parsed.data, warnings: issues }
}
