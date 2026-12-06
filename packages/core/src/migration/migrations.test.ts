import { describe, expect, it } from 'vitest'
import { CURRENT_SCHEMA_VERSION } from '../schema/version'
import { createDungeonFixture } from '../testing/fixtures'
import { findMigrationChainProblems } from './migrate'
import { MIGRATIONS, migrateToCurrent } from './migrations'

describe('the real migration registry', () => {
  it('forms a complete chain to the current schema version', () => {
    expect(findMigrationChainProblems(MIGRATIONS, CURRENT_SCHEMA_VERSION)).toEqual([])
  })

  it('leaves a current document as it is', () => {
    const dungeon = createDungeonFixture()
    const result = migrateToCurrent(dungeon)
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.document).toBe(dungeon)
  })

  it('refuses a document from a newer version', () => {
    const result = migrateToCurrent({ schemaVersion: CURRENT_SCHEMA_VERSION + 1 })
    expect(result).toMatchObject({ ok: false, reason: 'too-new' })
  })
})
