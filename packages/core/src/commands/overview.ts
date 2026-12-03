import { createBlankSpecialRule } from '../factories'
import {
  OverviewSchema,
  SpecialRuleSchema,
  type Dungeon,
  type Overview,
  type SpecialRule,
} from '../schema/dungeon'
import type { Id } from '../schema/primitives'
import { addItem, moveById, removeById, updateById } from '../util/collections'
import { applyPatch, type Patch } from '../util/records'
import { assertSchema } from '../validation/assertSchema'
import type { CommandContext } from './context'
import { withSpecialRules } from './helpers'

/**
 * The fields of the overview that can be edited directly. The special rules have their own commands.
 */
export const OVERVIEW_EDITABLE_FIELDS = ['premise', 'adapting'] as const

/**
 * The fields of a special rule that can be edited.
 */
export const SPECIAL_RULE_EDITABLE_FIELDS = ['title', 'text'] as const

/**
 * New values for the overview text. Fields that are left out stay as they are.
 */
export type OverviewPatch = Patch<Overview, (typeof OVERVIEW_EDITABLE_FIELDS)[number]>

/**
 * New values for a special rule. Fields that are left out stay as they are.
 */
export type SpecialRulePatch = Patch<SpecialRule, (typeof SPECIAL_RULE_EDITABLE_FIELDS)[number]>

/**
 * The result of adding a special rule.
 *
 * @argument dungeon The updated dungeon.
 * @argument ruleId The ID of the new rule, so the interface can focus it.
 */
export interface AddSpecialRuleResult {
  readonly dungeon: Dungeon
  readonly ruleId: Id
}

/**
 * Edits the introductory text of a dungeon. Anything else in the patch is ignored.
 *
 * @param dungeon The dungeon to change. It is not modified.
 * @param patch The new values.
 * @returns The updated dungeon, which is the very same object when nothing changed.
 * @throws {RangeError} If a value would make the overview invalid.
 */
export function updateOverview(dungeon: Dungeon, patch: OverviewPatch): Dungeon {
  const overview = applyPatch(dungeon.overview, patch, OVERVIEW_EDITABLE_FIELDS)
  if (overview === dungeon.overview) return dungeon
  assertSchema(OverviewSchema, overview, 'overview')
  return { ...dungeon, overview }
}

/**
 * Adds a blank special rule to the dungeon.
 *
 * @param context The services the command depends on.
 * @param dungeon The dungeon to change. It is not modified.
 * @param index The position in the list of rules. Defaults to the end.
 * @returns The updated dungeon and the new rule's ID.
 * @throws {RangeError} If the position is outside the list.
 */
export function addSpecialRule(
  context: CommandContext,
  dungeon: Dungeon,
  index?: number,
): AddSpecialRuleResult {
  const rule = createBlankSpecialRule(context.newId())
  return {
    dungeon: withSpecialRules(dungeon, (rules) => addItem(rules, rule, index)),
    ruleId: rule.id,
  }
}

/**
 * Removes a special rule.
 *
 * @param dungeon The dungeon to change. It is not modified.
 * @param ruleId The rule to remove.
 * @returns The updated dungeon.
 * @throws {RangeError} If the rule does not exist.
 */
export function removeSpecialRule(dungeon: Dungeon, ruleId: Id): Dungeon {
  return withSpecialRules(dungeon, (rules) => removeById(rules, ruleId, 'special rule'))
}

/**
 * Moves a special rule to a new position in the list.
 *
 * @param dungeon The dungeon to change. It is not modified.
 * @param ruleId The rule to move.
 * @param toIndex The position the rule should have afterwards.
 * @returns The updated dungeon, which is the very same object when the rule is already there.
 * @throws {RangeError} If the rule does not exist or the position is outside the list.
 */
export function moveSpecialRule(dungeon: Dungeon, ruleId: Id, toIndex: number): Dungeon {
  return withSpecialRules(dungeon, (rules) => moveById(rules, ruleId, toIndex, 'special rule'))
}

/**
 * Edits a special rule's title or text.
 *
 * @param dungeon The dungeon to change. It is not modified.
 * @param ruleId The rule to edit.
 * @param patch The new values.
 * @returns The updated dungeon, which is the very same object when nothing changed.
 * @throws {RangeError} If the rule does not exist or a value would make it invalid.
 */
export function updateSpecialRule(dungeon: Dungeon, ruleId: Id, patch: SpecialRulePatch): Dungeon {
  return withSpecialRules(dungeon, (rules) =>
    updateById(
      rules,
      ruleId,
      (rule) => {
        const updated = applyPatch(rule, patch, SPECIAL_RULE_EDITABLE_FIELDS)
        if (updated !== rule) assertSchema(SpecialRuleSchema, updated, 'special rule')
        return updated
      },
      'special rule',
    ),
  )
}
