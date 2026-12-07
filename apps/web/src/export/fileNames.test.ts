import { describe, expect, it } from 'vitest'
import { backupFileName, fileNameFor } from './fileNames.ts'

describe('fileNameFor', () => {
  it('names a file after its title', () => {
    expect(fileNameFor('Echoing Cistern', 'md')).toBe('Echoing Cistern.md')
    expect(fileNameFor('Echoing   Cistern ', 'zip')).toBe('Echoing Cistern.zip')
  })

  it('drops characters that are not allowed, including control characters', () => {
    expect(fileNameFor('a/b:c*d?', 'md')).toBe('abcd.md')
    expect(fileNameFor('a\u0001b', 'md')).toBe('ab.md')
  })

  it('falls back to a plain name when nothing usable is left', () => {
    expect(fileNameFor('', 'md')).toBe('dungeon.md')
    expect(fileNameFor('   ', 'md')).toBe('dungeon.md')
    expect(fileNameFor('???', 'md')).toBe('dungeon.md')
  })

  it('cuts trailing dots and spaces, shortens long names, and avoids reserved names', () => {
    expect(fileNameFor('Hi...', 'md')).toBe('Hi.md')
    expect(fileNameFor('x'.repeat(200), 'md')).toBe(`${'x'.repeat(80)}.md`)
    expect(fileNameFor('CON', 'md')).toBe('_CON.md')
    expect(fileNameFor('Crypt of Ægir', 'md')).toBe('Crypt of Ægir.md')
  })
})

describe('backupFileName', () => {
  it('uses the local date with a padded month and day', () => {
    expect(backupFileName(new Date(2026, 11, 7))).toBe('unto-the-depths-backup-2026-12-07.zip')
    expect(backupFileName(new Date(2027, 0, 3))).toBe('unto-the-depths-backup-2027-01-03.zip')
  })
})
