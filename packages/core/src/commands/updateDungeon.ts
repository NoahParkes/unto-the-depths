import { DungeonSchema, type Dungeon } from '../schema/dungeon'
import { applyPatch, type Patch } from '../util/records'
import { assertSchema } from '../validation/assertSchema'

/**
 * The fields of a dungeon that can be edited directly. Rooms, passageways and the overview have
 * their own commands.
 */
export const DUNGEON_EDITABLE_FIELDS = ['title', 'hostilityTier'] as const

/**
 * New values for a dungeon's own fields. Fields that are left out stay as they are.
 */
export type DungeonPatch = Patch<Dungeon, (typeof DUNGEON_EDITABLE_FIELDS)[number]>

/**
 * Changes a dungeon's title or hostility tier. Anything else in the patch is ignored.
 *
 * @param dungeon The dungeon to change. It is not modified.
 * @param patch The new values. The hostility tier must be a whole number from 0 to 5.
 * @returns The updated dungeon, which is the very same object when nothing changed.
 * @throws {RangeError} If a value would make the dungeon invalid.
 */
export function updateDungeon(dungeon: Dungeon, patch: DungeonPatch): Dungeon {
  const updated = applyPatch(dungeon, patch, DUNGEON_EDITABLE_FIELDS)
  if (updated !== dungeon) {
    assertSchema(DungeonSchema.shape.title, updated.title, 'dungeon title')
    assertSchema(DungeonSchema.shape.hostilityTier, updated.hostilityTier, 'hostility tier')
  }
  return updated
}
