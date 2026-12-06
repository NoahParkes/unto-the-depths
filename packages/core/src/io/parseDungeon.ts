import type { MigrationFailureReason } from '../migration/migrate'
import { migrateToCurrent } from '../migration/migrations'
import type { Dungeon } from '../schema/dungeon'
import { createIssue, type IssueCode, type ValidationIssue } from '../validation/issue'
import { validateDungeon } from '../validation/validate'

/**
 * The outcome of parsing a dungeon from untrusted input.
 *
 * @argument dungeon On success, the validated dungeon at the current schema version.
 * @argument warnings On success, problems worth fixing that do not stop the dungeon being used.
 * @argument migratedFrom On success, the schema version the input started at, or undefined when it
 * was already current.
 * @argument issues On failure, every problem found.
 */
export type ParseResult =
  | {
      readonly ok: true
      readonly dungeon: Dungeon
      readonly warnings: readonly ValidationIssue[]
      readonly migratedFrom: number | undefined
    }
  | { readonly ok: false; readonly issues: readonly ValidationIssue[] }

/**
 * The issue code reported for each way migration can fail. Typed as a Record so that adding a new
 * failure reason requires an entry here.
 */
const MIGRATION_ISSUE_CODES: Record<MigrationFailureReason, IssueCode> = {
  'not-an-object': 'document-not-object',
  'invalid-version': 'version-invalid',
  'too-new': 'version-too-new',
  unsupported: 'version-unsupported',
}

/**
 * Turns untrusted input into a validated dungeon: the input is brought up to the current schema
 * version, then checked against the schema and the whole-document rules. This is the one way a
 * dungeon from a file, storage or a bundled example should enter the app. It never throws, whatever it
 * is given.
 *
 * @param input The value to parse, such as parsed JSON.
 * @returns The dungeon with any warnings, or every issue found.
 */
export function parseDungeon(input: unknown): ParseResult {
  const migration = migrateToCurrent(input)
  if (!migration.ok) {
    const path = migration.reason === 'not-an-object' ? [] : ['schemaVersion']
    return {
      ok: false,
      issues: [createIssue(MIGRATION_ISSUE_CODES[migration.reason], migration.message, path)],
    }
  }

  const validation = validateDungeon(migration.document)
  if (!validation.ok) return { ok: false, issues: validation.issues }

  return {
    ok: true,
    dungeon: validation.dungeon,
    warnings: validation.warnings,
    migratedFrom: migration.fromVersion === migration.toVersion ? undefined : migration.fromVersion,
  }
}

/**
 * Parses a dungeon from JSON text, such as the contents of an imported file. Text that is not valid
 * JSON is reported as an issue, and valid JSON then goes through {@link parseDungeon}. It never throws.
 *
 * @param text The JSON text.
 * @returns The dungeon with any warnings, or every issue found.
 */
export function parseDungeonJson(text: string): ParseResult {
  let value: unknown
  try {
    value = JSON.parse(text)
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error)
    return {
      ok: false,
      issues: [createIssue('json-invalid', `The text is not valid JSON: ${reason}`, [])],
    }
  }
  return parseDungeon(value)
}
