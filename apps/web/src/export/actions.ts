import type { Dungeon } from '@utd/core'
import {
  describeImport,
  exportBundleBytes,
  importBundleBytes,
  type ImportOutcome,
} from './backup.ts'
import { downloadFile } from './download.ts'
import { backupFileName, fileNameFor } from './fileNames.ts'
import { dungeonToMarkdown } from './markdown.ts'

/**
 * Saves one dungeon as a bundle file.
 *
 * @param dungeon The dungeon, including any unsaved edits.
 * @returns The name of the file saved.
 */
export function exportDungeonBundle(dungeon: Dungeon): string {
  const name = fileNameFor(dungeon.title, 'zip')
  downloadFile(name, exportBundleBytes([dungeon], 'dungeon', Date.now()), 'application/zip')
  return name
}

/**
 * Saves one dungeon as a Markdown file.
 *
 * @param dungeon The dungeon, including any unsaved edits.
 * @returns The name of the file saved.
 */
export function exportDungeonMarkdown(dungeon: Dungeon): string {
  const name = fileNameFor(dungeon.title, 'md')
  downloadFile(name, dungeonToMarkdown(dungeon), 'text/markdown;charset=utf-8')
  return name
}

/**
 * Saves several dungeons as one backup file.
 *
 * @param dungeons The dungeons to back up.
 * @returns The name of the file saved.
 */
export function backUpLibrary(dungeons: readonly Dungeon[]): string {
  const name = backupFileName(new Date())
  downloadFile(name, exportBundleBytes(dungeons, 'library', Date.now()), 'application/zip')
  return name
}

/**
 * Restores dungeons from the bytes of a backup or export file.
 *
 * @param bytes The file's bytes.
 * @param add Adds one dungeon to the library, and says whether it worked.
 * @returns What to tell the person.
 */
export async function restoreFromFile(
  bytes: Uint8Array,
  add: (dungeon: Dungeon) => Promise<boolean>,
): Promise<ImportOutcome> {
  return describeImport(await importBundleBytes(bytes, add))
}
