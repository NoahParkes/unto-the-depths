import { getOwn, isRecord } from '../util/records'

/**
 * One step that upgrades a document by a single schema version. A migration must build and return a
 * new object and never modify the document it is given.
 *
 * @argument from The version this step upgrades from. It produces version `from + 1`.
 * @argument migrate Turns a document of version `from` into a document of the next version. The
 * version number itself is set by the engine, so the step does not need to change it.
 */
export interface Migration {
  readonly from: number
  readonly migrate: (document: Readonly<Record<string, unknown>>) => Record<string, unknown>
}

/**
 * Why a document could not be brought up to date.
 *
 * - `not-an-object`: the value is not an object at all.
 * - `invalid-version`: `schemaVersion` is missing or is not a whole number of at least 1.
 * - `too-new`: the document is from a newer version of the app than this one.
 * - `unsupported`: no chain of migrations leads from the document's version to the current one.
 */
export type MigrationFailureReason = 'not-an-object' | 'invalid-version' | 'too-new' | 'unsupported'

/**
 * The outcome of migrating a document.
 *
 * @argument document On success, the document at the target version. It is the very same object as
 * the input when no migration was needed.
 * @argument fromVersion On success, the version the document started at.
 * @argument toVersion On success, the version it was brought to.
 * @argument reason On failure, why migration failed.
 * @argument message On failure, an explanation fit to show the user.
 */
export type MigrationResult =
  | {
      readonly ok: true
      readonly document: Readonly<Record<string, unknown>>
      readonly fromVersion: number
      readonly toVersion: number
    }
  | { readonly ok: false; readonly reason: MigrationFailureReason; readonly message: string }

/**
 * Builds a failed result.
 *
 * @param reason Why migration failed.
 * @param message An explanation fit to show the user.
 * @returns The failed result.
 */
function failure(reason: MigrationFailureReason, message: string): MigrationResult {
  return { ok: false, reason, message }
}

/**
 * Brings an untrusted document up to a target schema version by applying migrations in order. After
 * each step the engine sets `schemaVersion` itself. The input is never modified.
 *
 * @param input The value to migrate, such as parsed JSON.
 * @param targetVersion The version to bring the document to.
 * @param migrations The available steps, in any order.
 * @returns The migrated document, or the reason it could not be migrated.
 */
export function migrateDocument(
  input: unknown,
  targetVersion: number,
  migrations: readonly Migration[],
): MigrationResult {
  if (!isRecord(input)) return failure('not-an-object', 'The document is not an object.')

  const version = getOwn(input, 'schemaVersion')
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
    return failure('invalid-version', 'The document has no valid schema version.')
  }
  if (version > targetVersion) {
    return failure(
      'too-new',
      `This document uses schema version ${version}, but this app understands up to version ${targetVersion}. Update the app to open it.`,
    )
  }

  let document: Readonly<Record<string, unknown>> = input
  for (let current = version; current < targetVersion; current++) {
    const migration = migrations.find((candidate) => candidate.from === current)
    if (migration === undefined) {
      return failure('unsupported', `No migration from schema version ${current} is available.`)
    }
    document = { ...migration.migrate(document), schemaVersion: current + 1 }
  }

  return { ok: true, document, fromVersion: version, toVersion: targetVersion }
}

/**
 * Checks that a set of migrations forms a complete chain: exactly one step from every version below
 * the target, and no steps outside that range. Used by a test on the real registry, so raising the
 * current version without adding a step fails the build.
 *
 * @param migrations The steps to check.
 * @param targetVersion The version the chain must lead to.
 * @returns A description of each problem found, or an empty list when the chain is complete.
 */
export function findMigrationChainProblems(
  migrations: readonly Migration[],
  targetVersion: number,
): string[] {
  const problems: string[] = []
  const seen = new Set<number>()

  for (const { from } of migrations) {
    if (!Number.isInteger(from) || from < 1 || from >= targetVersion) {
      problems.push(
        `Migration from version ${from} must be a whole number of at least 1 and below ${targetVersion}`,
      )
    } else if (seen.has(from)) {
      problems.push(`More than one migration starts from version ${from}`)
    }
    seen.add(from)
  }

  for (let version = 1; version < targetVersion; version++) {
    if (!seen.has(version)) problems.push(`No migration starts from version ${version}`)
  }
  return problems
}
