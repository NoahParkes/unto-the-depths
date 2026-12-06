import { CURRENT_SCHEMA_VERSION } from '../schema/version'
import { migrateDocument, type Migration, type MigrationResult } from './migrate'

/**
 * Every migration the app knows, one for each schema version below the current one. There are none
 * yet, because version 1 is the first. When {@link CURRENT_SCHEMA_VERSION} is raised, add a step that
 * upgrades the previous version, and keep a document of the old version as a test fixture. A test
 * fails until the chain is complete.
 */
export const MIGRATIONS: readonly Migration[] = []

/**
 * Brings an untrusted document up to the current schema version.
 *
 * @param input The value to migrate, such as parsed JSON.
 * @returns The migrated document, or the reason it could not be migrated.
 */
export function migrateToCurrent(input: unknown): MigrationResult {
  return migrateDocument(input, CURRENT_SCHEMA_VERSION, MIGRATIONS)
}
