import { createBundle, readBundle, type BundleScope, type Dungeon } from '@utd/core'
import type { NoticeKind } from '../announce/notices.ts'
import { UNTITLED_DUNGEON } from '../library/labels.ts'

/**
 * The version of the app, recorded in the backups it makes for information.
 */
export const APP_VERSION = '0.1.0'

/**
 * What happened when a backup file was restored.
 *
 * @argument imported How many dungeons were added.
 * @argument skipped The titles of dungeons that could not be added.
 * @argument failure Why the whole file could not be read, or undefined if it could.
 */
export interface ImportSummary {
  readonly imported: number
  readonly skipped: readonly string[]
  readonly failure: string | undefined
}

/**
 * What to tell the person after a restore.
 *
 * @argument kind How serious it is.
 * @argument message The sentence to show.
 */
export interface ImportOutcome {
  readonly kind: NoticeKind
  readonly message: string
}

/**
 * Packs dungeons into a bundle file.
 *
 * @param dungeons The dungeons to pack.
 * @param scope `dungeon` for one dungeon, or `library` for a whole backup.
 * @param exportedAt When the bundle is made, in milliseconds.
 * @returns The zip file's bytes.
 * @throws {RangeError} If the dungeons cannot be made into a bundle of that scope.
 */
export function exportBundleBytes(
  dungeons: readonly Dungeon[],
  scope: BundleScope,
  exportedAt: number,
): Uint8Array {
  return createBundle({ scope, dungeons, exportedAt, appVersion: APP_VERSION })
}

/**
 * Reads a bundle file and adds each dungeon in it, one at a time. A dungeon that cannot be read or
 * added is skipped without stopping the others.
 *
 * @param bytes The file's bytes.
 * @param add Adds one dungeon, and says whether it worked.
 * @returns What happened.
 */
export async function importBundleBytes(
  bytes: Uint8Array,
  add: (dungeon: Dungeon) => Promise<boolean>,
): Promise<ImportSummary> {
  const result = readBundle(bytes)
  if (!result.ok) {
    return {
      imported: 0,
      skipped: [],
      failure: result.issues[0]?.message ?? 'The file could not be read.',
    }
  }

  let imported = 0
  const skipped: string[] = []
  for (const entry of result.dungeons) {
    const label = entry.title.trim() === '' ? UNTITLED_DUNGEON : entry.title.trim()
    if (entry.result.ok && (await add(entry.result.dungeon))) imported += 1
    else skipped.push(label)
  }
  return { imported, skipped, failure: undefined }
}

/**
 * Words the result of a restore for the person.
 *
 * @param summary What happened.
 * @returns How serious it is and what to say.
 */
export function describeImport(summary: ImportSummary): ImportOutcome {
  if (summary.failure !== undefined) {
    return { kind: 'error', message: `Could not restore from the file. ${summary.failure}` }
  }
  const quoted = summary.skipped.map((title) => `"${title}"`).join(', ')
  const added = `${summary.imported} ${summary.imported === 1 ? 'dungeon' : 'dungeons'}`
  if (summary.imported === 0 && summary.skipped.length === 0) {
    return { kind: 'info', message: 'The file contained no dungeons.' }
  }
  if (summary.imported === 0) {
    return { kind: 'error', message: `No dungeons could be restored. Skipped: ${quoted}.` }
  }
  if (summary.skipped.length === 0) {
    return { kind: 'success', message: `Restored ${added} from the file.` }
  }
  return {
    kind: 'warning',
    message: `Restored ${added}. ${summary.skipped.length} could not be restored: ${quoted}.`,
  }
}
