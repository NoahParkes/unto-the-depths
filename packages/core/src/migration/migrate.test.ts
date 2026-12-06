import { describe, expect, it } from 'vitest'
import { deepFreeze } from '../testing/freeze'
import { findMigrationChainProblems, migrateDocument, type Migration } from './migrate'

/**
 * A fake history: version 1 called the title `name`, version 2 renamed it and version 3 added tags.
 */
const FAKE_MIGRATIONS: readonly Migration[] = [
  {
    from: 1,
    migrate: (document) => {
      const { name, ...rest } = document
      return { ...rest, title: name }
    },
  },
  { from: 2, migrate: (document) => ({ ...document, tags: [] }) },
]

describe('migrateDocument', () => {
  it('applies each step in order, sets the version after each, and does not modify its input', () => {
    const input = deepFreeze({ schemaVersion: 1, name: 'Cistern' })
    const result = migrateDocument(input, 3, FAKE_MIGRATIONS)
    expect(result).toEqual({
      ok: true,
      document: { schemaVersion: 3, title: 'Cistern', tags: [] },
      fromVersion: 1,
      toVersion: 3,
    })
  })

  it('starts part-way through the chain for a document that is already partly up to date', () => {
    const result = migrateDocument({ schemaVersion: 2, title: 'Cistern' }, 3, FAKE_MIGRATIONS)
    expect(result).toEqual({
      ok: true,
      document: { schemaVersion: 3, title: 'Cistern', tags: [] },
      fromVersion: 2,
      toVersion: 3,
    })
  })

  it('returns the very same document when it is already at the target version', () => {
    const input = deepFreeze({ schemaVersion: 3, title: 'Cistern', tags: [] })
    const result = migrateDocument(input, 3, FAKE_MIGRATIONS)
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.document).toBe(input)
      expect(result.fromVersion).toBe(3)
    }
  })

  it('sets the version itself, whatever a step claims', () => {
    const lying: Migration[] = [
      { from: 1, migrate: (document) => ({ ...document, schemaVersion: 99 }) },
    ]
    const result = migrateDocument({ schemaVersion: 1 }, 2, lying)
    expect(result.ok && result.document['schemaVersion']).toBe(2)
  })

  it('rejects values that are not objects', () => {
    for (const input of [null, undefined, [], 'text', 42]) {
      expect(migrateDocument(input, 1, [])).toMatchObject({ ok: false, reason: 'not-an-object' })
    }
  })

  it('rejects a missing or invalid version', () => {
    for (const schemaVersion of [undefined, '1', 0, -1, 1.5, Number.NaN, null]) {
      const input = schemaVersion === undefined ? {} : { schemaVersion }
      expect(migrateDocument(input, 3, FAKE_MIGRATIONS)).toMatchObject({
        ok: false,
        reason: 'invalid-version',
      })
    }
  })

  it('refuses a document from a newer version, naming both versions', () => {
    const result = migrateDocument({ schemaVersion: 4 }, 3, FAKE_MIGRATIONS)
    expect(result).toMatchObject({ ok: false, reason: 'too-new' })
    if (!result.ok) {
      expect(result.message).toContain('version 4')
      expect(result.message).toContain('version 3')
    }
  })

  it('reports a missing step in the chain', () => {
    expect(migrateDocument({ schemaVersion: 1 }, 2, [])).toMatchObject({
      ok: false,
      reason: 'unsupported',
      message: 'No migration from schema version 1 is available.',
    })
  })
})

describe('findMigrationChainProblems', () => {
  it('reports nothing for a complete chain, including the empty chain for version 1', () => {
    expect(findMigrationChainProblems(FAKE_MIGRATIONS, 3)).toEqual([])
    expect(findMigrationChainProblems([], 1)).toEqual([])
  })

  it('reports a step that is missing', () => {
    expect(
      findMigrationChainProblems([{ from: 1, migrate: (document) => ({ ...document }) }], 3),
    ).toEqual(['No migration starts from version 2'])
  })

  it('reports duplicate steps and steps outside the range', () => {
    const step = (document: Readonly<Record<string, unknown>>): Record<string, unknown> => ({
      ...document,
    })
    const problems = findMigrationChainProblems(
      [
        { from: 1, migrate: step },
        { from: 1, migrate: step },
        { from: 5, migrate: step },
      ],
      3,
    )
    expect(problems).toEqual([
      'More than one migration starts from version 1',
      'Migration from version 5 must be a whole number of at least 1 and below 3',
      'No migration starts from version 2',
    ])
  })
})
