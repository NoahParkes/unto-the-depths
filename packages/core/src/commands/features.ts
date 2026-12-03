import { createBlankFeature } from '../factories'
import type { Dungeon } from '../schema/dungeon'
import { FeatureSchema, type CreatureRef, type Feature, type FeatureKind } from '../schema/feature'
import type { Id } from '../schema/primitives'
import { addItem, moveById, removeById, updateById } from '../util/collections'
import { applyPatch } from '../util/records'
import { assertSchema } from '../validation/assertSchema'
import type { CommandContext } from './context'
import { withRoomFeatures } from './helpers'

/**
 * The fields of each kind of feature that can be edited directly. A feature's ID, kind and parts
 * have their own commands, so they cannot be changed through a patch. Typed as a Record so that
 * adding a new kind of feature requires an entry here.
 */
export const FEATURE_EDITABLE_FIELDS = {
  encounter: ['title', 'text', 'creatures'],
  roomTrap: ['title', 'text', 'hidden'],
  detail: ['title', 'text', 'trapped'],
} as const satisfies Record<FeatureKind, readonly string[]>

/**
 * New values for a feature. Fields that are left out stay as they are, and fields that do not
 * belong to the feature's kind are ignored.
 *
 * @argument title The feature's name.
 * @argument text The description shown to the players.
 * @argument creatures The creatures of an encounter.
 * @argument hidden The successes needed to spot a room trap, a whole number of at least 1.
 * @argument trapped Whether a detail is booby-trapped.
 */
export interface FeaturePatch {
  readonly title?: string | undefined
  readonly text?: string | undefined
  readonly creatures?: CreatureRef[] | undefined
  readonly hidden?: number | undefined
  readonly trapped?: boolean | undefined
}

/**
 * The result of adding a feature.
 *
 * @argument dungeon The updated dungeon.
 * @argument featureId The ID of the new feature, so the interface can select it.
 */
export interface AddFeatureResult {
  readonly dungeon: Dungeon
  readonly featureId: Id
}

/**
 * Applies a patch to a feature, changing only the fields that belong to its kind.
 *
 * @param feature The feature to update.
 * @param patch The new values.
 * @returns The updated feature, or the same feature when nothing changes.
 */
function applyFeaturePatch(feature: Feature, patch: FeaturePatch): Feature {
  switch (feature.kind) {
    case 'encounter':
      return applyPatch(feature, patch, FEATURE_EDITABLE_FIELDS.encounter)
    case 'roomTrap':
      return applyPatch(feature, patch, FEATURE_EDITABLE_FIELDS.roomTrap)
    case 'detail':
      return applyPatch(feature, patch, FEATURE_EDITABLE_FIELDS.detail)
  }
}

/**
 * Adds a blank feature to a room. Display order follows the rules, so the position only matters
 * among features of the same kind, such as the details.
 *
 * @param context The services the command depends on.
 * @param dungeon The dungeon to change. It is not modified.
 * @param roomId The room to add to.
 * @param kind The kind of feature to add.
 * @param index The position in the room's stored list. Defaults to the end.
 * @returns The updated dungeon and the new feature's ID.
 * @throws {RangeError} If the room does not exist or the position is outside the list.
 */
export function addFeature(
  context: CommandContext,
  dungeon: Dungeon,
  roomId: Id,
  kind: FeatureKind,
  index?: number,
): AddFeatureResult {
  const feature = createBlankFeature(context.newId(), kind)
  return {
    dungeon: withRoomFeatures(dungeon, roomId, (features) => addItem(features, feature, index)),
    featureId: feature.id,
  }
}

/**
 * Removes a feature, together with its parts.
 *
 * @param dungeon The dungeon to change. It is not modified.
 * @param roomId The room the feature is in.
 * @param featureId The feature to remove.
 * @returns The updated dungeon.
 * @throws {RangeError} If the room or feature does not exist.
 */
export function removeFeature(dungeon: Dungeon, roomId: Id, featureId: Id): Dungeon {
  return withRoomFeatures(dungeon, roomId, (features) => removeById(features, featureId, 'feature'))
}

/**
 * Moves a feature to a new position in the room's stored list.
 *
 * @param dungeon The dungeon to change. It is not modified.
 * @param roomId The room the feature is in.
 * @param featureId The feature to move.
 * @param toIndex The position the feature should have afterwards.
 * @returns The updated dungeon, which is the very same object when the feature is already there.
 * @throws {RangeError} If the room or feature does not exist, or the position is outside the list.
 */
export function moveFeature(dungeon: Dungeon, roomId: Id, featureId: Id, toIndex: number): Dungeon {
  return withRoomFeatures(dungeon, roomId, (features) =>
    moveById(features, featureId, toIndex, 'feature'),
  )
}

/**
 * Edits a feature's own fields.
 *
 * @param dungeon The dungeon to change. It is not modified.
 * @param roomId The room the feature is in.
 * @param featureId The feature to edit.
 * @param patch The new values.
 * @returns The updated dungeon, which is the very same object when nothing changed.
 * @throws {RangeError} If the room or feature does not exist, or a value would make the feature invalid.
 */
export function updateFeature(
  dungeon: Dungeon,
  roomId: Id,
  featureId: Id,
  patch: FeaturePatch,
): Dungeon {
  return withRoomFeatures(dungeon, roomId, (features) =>
    updateById(
      features,
      featureId,
      (feature) => {
        const updated = applyFeaturePatch(feature, patch)
        if (updated !== feature) assertSchema(FeatureSchema, updated, 'feature')
        return updated
      },
      'feature',
    ),
  )
}
