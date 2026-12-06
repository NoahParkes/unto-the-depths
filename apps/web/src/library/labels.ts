import type { DungeonSummary } from '@utd/core'

/**
 * What a dungeon with no title is called in lists and messages.
 */
export const UNTITLED_DUNGEON = 'Untitled dungeon'

/**
 * Gives the name to show for a dungeon.
 *
 * @param dungeon Anything with a title, such as a summary.
 * @returns The title, or {@link UNTITLED_DUNGEON} if it is empty or only spaces.
 */
export function dungeonLabel(dungeon: Pick<DungeonSummary, 'title'>): string {
  const title = dungeon.title.trim()
  return title === '' ? UNTITLED_DUNGEON : title
}

/**
 * Describes a number of rooms in words.
 *
 * @param count How many rooms.
 * @returns Text such as `1 room` or `3 rooms`.
 */
export function describeRooms(count: number): string {
  return count === 1 ? '1 room' : `${count} rooms`
}

/**
 * Gives the title for a copy of a dungeon.
 *
 * @param title The original's title, which may be empty.
 * @returns The title with ` (copy)` added, using {@link UNTITLED_DUNGEON} if the original had none.
 */
export function copyTitle(title: string): string {
  const trimmed = title.trim()
  return `${trimmed === '' ? UNTITLED_DUNGEON : trimmed} (copy)`
}

/**
 * Writes a time for display, in the person's own language and local time zone.
 *
 * @param milliseconds The time, in milliseconds since 1970.
 * @param locale The language to use, such as `en-US`. Defaults to the browser's.
 * @returns The date and time, such as `Dec 6, 2026, 6:17 PM`.
 */
export function formatTimestamp(milliseconds: number, locale?: string): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(
    milliseconds,
  )
}
