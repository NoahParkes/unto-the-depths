import type { Feature, FeatureKind } from '../schema/feature'
import type { Room } from '../schema/room'

/**
 * The markers shown beside a room's name.
 *
 * @argument dark Whether the room is without light, shown as D.
 * @argument trap Whether the room contains a room trap, shown as T.
 * @argument encounter Whether the room contains an encounter, shown as E.
 */
export interface RoomFlags {
  readonly dark: boolean
  readonly trap: boolean
  readonly encounter: boolean
}

/**
 * The letter shown for each flag, in the order the rulebook prints them.
 */
const FLAG_LETTERS: readonly (readonly [keyof RoomFlags, string])[] = [
  ['dark', 'D'],
  ['trap', 'T'],
  ['encounter', 'E'],
]

/**
 * Returns whether any feature in the list is of the given kind.
 *
 * @param features The features to search.
 * @param kind The kind of feature to look for.
 * @returns True if at least one feature has that kind.
 */
export function hasFeatureOfKind(features: readonly Feature[], kind: FeatureKind): boolean {
  return features.some((feature) => feature.kind === kind)
}

/**
 * Works out a room's flags. Only room traps count towards the trap flag, so a trapped detail,
 * such as a booby-trapped chest, does not mark the room.
 *
 * @param room The room to inspect.
 * @returns The room's darkness, trap and encounter flags.
 */
export function getRoomFlags(room: Room): RoomFlags {
  return {
    dark: room.dark,
    trap: hasFeatureOfKind(room.features, 'roomTrap'),
    encounter: hasFeatureOfKind(room.features, 'encounter'),
  }
}

/**
 * Formats flags the way adventures print them beside a room's name, such as `(D,T)`.
 *
 * @param flags The flags to format.
 * @returns The flag letters in brackets, or an empty string when no flag is set.
 */
export function formatRoomFlags(flags: RoomFlags): string {
  const letters = FLAG_LETTERS.filter(([flag]) => flags[flag]).map(([, letter]) => letter)
  return letters.length === 0 ? '' : `(${letters.join(',')})`
}
