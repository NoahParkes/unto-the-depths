import { StoreError, type DungeonRecord, type Id, type LibraryStore } from '@utd/core'
import { describeError } from '../library/errors.ts'

/**
 * What happened when a dungeon was opened for the editor.
 *
 * - `ready`: the dungeon was loaded and can be edited.
 * - `trashed`: the dungeon exists but is in the trash, so it must be restored before it can be edited.
 * - `not-found`: there is no dungeon with that ID.
 * - `failed`: the dungeon could not be read. `message` says why.
 */
export type OpenResult =
  | { readonly kind: 'ready'; readonly record: DungeonRecord }
  | { readonly kind: 'trashed'; readonly record: DungeonRecord }
  | { readonly kind: 'not-found' }
  | { readonly kind: 'failed'; readonly message: string }

/**
 * Loads a dungeon for the editor. It never throws: every outcome is a value.
 *
 * @param store The library store.
 * @param id The dungeon's ID.
 * @returns What happened.
 */
export async function openDungeon(store: Pick<LibraryStore, 'load'>, id: Id): Promise<OpenResult> {
  try {
    const record = await store.load(id)
    return record.trashedAt === undefined ? { kind: 'ready', record } : { kind: 'trashed', record }
  } catch (error) {
    if (error instanceof StoreError && error.code === 'not-found') return { kind: 'not-found' }
    return { kind: 'failed', message: describeError(error) }
  }
}
