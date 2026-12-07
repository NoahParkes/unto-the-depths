import {
  createDungeon,
  createEchoingCisternFixture,
  createSequentialIdGenerator,
  type Dungeon,
} from '@utd/core'
import { describe, expect, it } from 'vitest'
import { describeImport, exportBundleBytes, importBundleBytes } from './backup.ts'

const NOW = 1_700_000_000_000

/**
 * Builds a small valid dungeon with its own ID.
 *
 * @param prefix The prefix of its IDs.
 * @param title Its title.
 * @returns The dungeon.
 */
function small(prefix: string, title: string): Dungeon {
  return createDungeon({ newId: createSequentialIdGenerator(prefix) }, { title })
}

describe('exportBundleBytes and importBundleBytes', () => {
  it('give back an equal dungeon after a round trip', async () => {
    const cistern = createEchoingCisternFixture()
    const added: Dungeon[] = []

    const summary = await importBundleBytes(
      exportBundleBytes([cistern], 'dungeon', NOW),
      (dungeon) => {
        added.push(dungeon)
        return Promise.resolve(true)
      },
    )

    expect(summary).toEqual({ imported: 1, skipped: [], failure: undefined })
    expect(added).toEqual([cistern])
  })

  it('restore every dungeon of a library backup', async () => {
    const added: string[] = []
    const bytes = exportBundleBytes(
      [createEchoingCisternFixture(), small('a', 'Small')],
      'library',
      NOW,
    )

    const summary = await importBundleBytes(bytes, (dungeon) => {
      added.push(dungeon.title)
      return Promise.resolve(true)
    })

    expect(summary.imported).toBe(2)
    expect(added).toEqual(['Echoing Cistern', 'Small'])
  })

  it('skip a dungeon that is not valid without losing the others', async () => {
    const broken = { ...small('b', 'Broken'), hostilityTier: 9 }
    const bytes = exportBundleBytes([broken, small('c', 'Fine')], 'library', NOW)
    const added: string[] = []

    const summary = await importBundleBytes(bytes, (dungeon) => {
      added.push(dungeon.title)
      return Promise.resolve(true)
    })

    expect(added).toEqual(['Fine'])
    expect(summary).toEqual({ imported: 1, skipped: ['Broken'], failure: undefined })
  })

  it('skip a dungeon that could not be added', async () => {
    const bytes = exportBundleBytes([small('d', 'Refused')], 'dungeon', NOW)

    const summary = await importBundleBytes(bytes, () => Promise.resolve(false))

    expect(summary).toEqual({ imported: 0, skipped: ['Refused'], failure: undefined })
  })

  it('report a file that is not a bundle, and never throw', async () => {
    for (const bytes of [new Uint8Array(0), new TextEncoder().encode('not a zip file')]) {
      const summary = await importBundleBytes(bytes, () => Promise.resolve(true))
      expect(summary.imported).toBe(0)
      expect(summary.failure).toEqual(expect.any(String))
    }
  })
})

describe('describeImport', () => {
  it('words each outcome', () => {
    expect(describeImport({ imported: 1, skipped: [], failure: undefined })).toEqual({
      kind: 'success',
      message: 'Restored 1 dungeon from the file.',
    })
    expect(describeImport({ imported: 3, skipped: [], failure: undefined }).message).toBe(
      'Restored 3 dungeons from the file.',
    )
    expect(describeImport({ imported: 2, skipped: ['X'], failure: undefined })).toEqual({
      kind: 'warning',
      message: 'Restored 2 dungeons. 1 could not be restored: "X".',
    })
    expect(describeImport({ imported: 0, skipped: ['X', 'Y'], failure: undefined })).toEqual({
      kind: 'error',
      message: 'No dungeons could be restored. Skipped: "X", "Y".',
    })
    expect(describeImport({ imported: 0, skipped: [], failure: undefined })).toEqual({
      kind: 'info',
      message: 'The file contained no dungeons.',
    })
    expect(describeImport({ imported: 0, skipped: [], failure: 'It is damaged.' })).toEqual({
      kind: 'error',
      message: 'Could not restore from the file. It is damaged.',
    })
  })
})
