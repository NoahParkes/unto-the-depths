import { createBlankPart } from '../factories'
import type { Check } from '../schema/check'
import type { Dungeon } from '../schema/dungeon'
import { PartSchema, type Part, type PartKind } from '../schema/part'
import type { Id } from '../schema/primitives'
import { addItem, moveById, removeById, updateById } from '../util/collections'
import { applyPatch } from '../util/records'
import { assertSchema } from '../validation/assertSchema'
import type { CommandContext } from './context'
import { withFeatureParts } from './helpers'

/**
 * The fields shared by the parts that are text with an optional check.
 */
const TEXT_AND_CHECK = ['text', 'check'] as const

/**
 * The fields of each kind of part that can be edited directly. A part's ID and kind cannot be changed.
 * Typed as a Record so that adding a new kind of part requires an entry here.
 */
export const PART_EDITABLE_FIELDS = {
  note: ['text'],
  check: ['check', 'text'],
  trigger: TEXT_AND_CHECK,
  effect: TEXT_AND_CHECK,
  disarm: TEXT_AND_CHECK,
  item: ['name', 'text', 'value'],
} as const satisfies Record<PartKind, readonly string[]>

/**
 * New values for a part. Fields that are left out stay as they are, fields that do not belong to the
 * part's kind are ignored, and null removes an optional field. Removing a required field, such as
 * a note's text, is rejected.
 *
 * @argument text The written content of a note, trigger, effect or disarm, or the optional description of a check or item.
 * @argument check The check of a check part, or the optional check of a trigger, effect or disarm.
 * @argument name An item's name.
 * @argument value An item's treasure value, a whole number of at least 0.
 */
export interface PartPatch {
  readonly text?: string | null | undefined
  readonly check?: Check | null | undefined
  readonly name?: string | undefined
  readonly value?: number | null | undefined
}

/**
 * The result of adding a part.
 *
 * @argument dungeon The updated dungeon.
 * @argument partId The ID of the new part, so the interface can focus it.
 */
export interface AddPartResult {
  readonly dungeon: Dungeon
  readonly partId: Id
}

/**
 * Applies a patch to a part, changing only the fields that belong to its kind.
 *
 * @param part The part to update.
 * @param patch The new values.
 * @returns The updated part, or the same part when nothing changes.
 */
function applyPartPatch(part: Part, patch: PartPatch): Part {
  switch (part.kind) {
    case 'note':
      return applyPatch(part, patch, PART_EDITABLE_FIELDS.note)
    case 'check':
      return applyPatch(part, patch, PART_EDITABLE_FIELDS.check)
    case 'trigger':
    case 'effect':
    case 'disarm':
      return applyPatch(part, patch, TEXT_AND_CHECK)
    case 'item':
      return applyPatch(part, patch, PART_EDITABLE_FIELDS.item)
  }
}

/**
 * Adds a blank part to a feature.
 *
 * @param context The services the command depends on.
 * @param dungeon The dungeon to change. It is not modified.
 * @param roomId The room the feature is in.
 * @param featureId The feature to add to.
 * @param kind The kind of part to add.
 * @param index The position in the feature's list. Defaults to the end.
 * @returns The updated dungeon and the new part's ID.
 * @throws {RangeError} If the room or feature does not exist, or the position is outside the list.
 */
export function addPart(
  context: CommandContext,
  dungeon: Dungeon,
  roomId: Id,
  featureId: Id,
  kind: PartKind,
  index?: number,
): AddPartResult {
  const part = createBlankPart(context.newId(), kind)
  return {
    dungeon: withFeatureParts(dungeon, roomId, featureId, (parts) => addItem(parts, part, index)),
    partId: part.id,
  }
}

/**
 * Removes a part.
 *
 * @param dungeon The dungeon to change. It is not modified.
 * @param roomId The room the feature is in.
 * @param featureId The feature the part is in.
 * @param partId The part to remove.
 * @returns The updated dungeon.
 * @throws {RangeError} If the room, feature or part does not exist.
 */
export function removePart(dungeon: Dungeon, roomId: Id, featureId: Id, partId: Id): Dungeon {
  return withFeatureParts(dungeon, roomId, featureId, (parts) => removeById(parts, partId, 'part'))
}

/**
 * Moves a part to a new position in its feature's list.
 *
 * @param dungeon The dungeon to change. It is not modified.
 * @param roomId The room the feature is in.
 * @param featureId The feature the part is in.
 * @param partId The part to move.
 * @param toIndex The position the part should have afterwards.
 * @returns The updated dungeon, which is the very same object when the part is already there.
 * @throws {RangeError} If the room, feature or part does not exist, or the position is outside the list.
 */
export function movePart(
  dungeon: Dungeon,
  roomId: Id,
  featureId: Id,
  partId: Id,
  toIndex: number,
): Dungeon {
  return withFeatureParts(dungeon, roomId, featureId, (parts) =>
    moveById(parts, partId, toIndex, 'part'),
  )
}

/**
 * Edits a part's own fields.
 *
 * @param dungeon The dungeon to change. It is not modified.
 * @param roomId The room the feature is in.
 * @param featureId The feature the part is in.
 * @param partId The part to edit.
 * @param patch The new values.
 * @returns The updated dungeon, which is the very same object when nothing changed.
 * @throws {RangeError} If the room, feature or part does not exist, or a value would make the part invalid.
 */
export function updatePart(
  dungeon: Dungeon,
  roomId: Id,
  featureId: Id,
  partId: Id,
  patch: PartPatch,
): Dungeon {
  return withFeatureParts(dungeon, roomId, featureId, (parts) =>
    updateById(
      parts,
      partId,
      (part) => {
        const updated = applyPartPatch(part, patch)
        if (updated !== part) assertSchema(PartSchema, updated, 'part')
        return updated
      },
      'part',
    ),
  )
}
