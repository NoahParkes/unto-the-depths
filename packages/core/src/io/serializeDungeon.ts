import type { Dungeon } from '../schema/dungeon'

/**
 * The number of spaces used to indent saved dungeons, which keeps exported files readable and easy
 * to compare.
 */
export const DEFAULT_INDENT = 2

/**
 * Converts a dungeon to JSON text for saving or exporting. The output is deterministic: the same
 * dungeon always produces the same text, and {@link parseDungeonJson} reads it back to an equal dungeon.
 *
 * @param dungeon The dungeon to convert.
 * @param indent The number of spaces to indent by, or 0 for compact output on one line.
 * @returns The JSON text.
 */
export function serializeDungeon(dungeon: Dungeon, indent: number = DEFAULT_INDENT): string {
  return JSON.stringify(dungeon, null, indent)
}
