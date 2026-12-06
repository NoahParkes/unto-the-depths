import type { Dungeon } from '../schema/dungeon'
import type { Id } from '../schema/primitives'
import { compareText } from '../util/text'

/**
 * The bookkeeping kept with every stored dungeon.
 *
 * @argument revision Starts at 1 and increases by one with every change to the record, including
 * trashing and restoring. Saves must quote the revision they started from.
 * @argument createdAt When the dungeon was first stored, in milliseconds.
 * @argument updatedAt When the dungeon's contents were last saved, in milliseconds. Trashing does not change it.
 * @argument trashedAt When the dungeon was moved to the trash, or undefined if it is not in the trash.
 */
export interface RecordMeta {
  readonly revision: number
  readonly createdAt: number
  readonly updatedAt: number
  readonly trashedAt: number | undefined
}

/**
 * A stored dungeon with its bookkeeping.
 *
 * @argument dungeon The dungeon document. It is an immutable value and must never be modified.
 */
export interface DungeonRecord extends RecordMeta {
  readonly dungeon: Dungeon
}

/**
 * What a library list needs to know about a dungeon, without loading the whole document.
 *
 * @argument id The dungeon's ID.
 * @argument title The dungeon's title, which may be empty.
 * @argument hostilityTier The dungeon's hostility tier.
 * @argument roomCount How many rooms the dungeon has.
 */
export interface DungeonSummary extends RecordMeta {
  readonly id: Id
  readonly title: string
  readonly hostilityTier: number
  readonly roomCount: number
}

/**
 * Builds the summary of a record.
 *
 * @param record The record to summarise.
 * @returns The summary, which shares no objects with the record.
 */
export function summariseRecord(record: DungeonRecord): DungeonSummary {
  return {
    id: record.dungeon.id,
    title: record.dungeon.title,
    hostilityTier: record.dungeon.hostilityTier,
    roomCount: record.dungeon.roomOrder.length,
    revision: record.revision,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    trashedAt: record.trashedAt,
  }
}

/**
 * Sorts summaries for display: most recently updated first, and by ID where times are equal so the
 * order is always the same.
 *
 * @param summaries The summaries to sort. They are not modified.
 * @returns A new sorted list.
 */
export function sortSummaries(summaries: readonly DungeonSummary[]): DungeonSummary[] {
  return [...summaries].sort((a, b) => b.updatedAt - a.updatedAt || compareText(a.id, b.id))
}
