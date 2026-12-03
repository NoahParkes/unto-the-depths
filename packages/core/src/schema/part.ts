import { z } from 'zod'
import { CheckSchema } from './check'
import { IdSchema } from './primitives'

/**
 * Fields shared by every part.
 *
 * @argument id The unique identifier of the part.
 */
const partBase = { id: IdSchema }

/**
 * Fields shared by parts that are written text with an optional attached check.
 *
 * @argument text The written content, which may be empty while the part is being edited.
 * @argument check A check that applies to this text, if any.
 */
const textWithOptionalCheck = { text: z.string(), check: CheckSchema.optional() }

/**
 * Schema for a free-text note, such as a "Special:" rule.
 *
 * @argument text The note content, which may be empty while the part is being edited.
 */
export const NotePartSchema = z.strictObject({
  ...partBase,
  kind: z.literal('note'),
  text: z.string(),
})

/**
 * Schema for a standalone check, such as the difficulty of picking a lock.
 *
 * @argument check The check itself.
 * @argument text A description of what the check achieves, if any.
 */
export const CheckPartSchema = z.strictObject({
  ...partBase,
  kind: z.literal('check'),
  check: CheckSchema,
  text: z.string().optional(),
})

/**
 * Schema for what sets a trap off.
 */
export const TriggerPartSchema = z.strictObject({
  ...partBase,
  kind: z.literal('trigger'),
  ...textWithOptionalCheck,
})

/**
 * Schema for what happens when a trap goes off or a feature is used.
 */
export const EffectPartSchema = z.strictObject({
  ...partBase,
  kind: z.literal('effect'),
  ...textWithOptionalCheck,
})

/**
 * Schema for how a trap can be defused.
 */
export const DisarmPartSchema = z.strictObject({
  ...partBase,
  kind: z.literal('disarm'),
  ...textWithOptionalCheck,
})

/**
 * Schema for an item, such as treasure or equipment.
 *
 * @argument name The item's name, which may be empty while the part is being edited.
 * @argument text Further description or statistics, such as `d6` or `+1 AR`, if any.
 * @argument value The treasure value, if the item has one.
 */
export const ItemPartSchema = z.strictObject({
  ...partBase,
  kind: z.literal('item'),
  name: z.string(),
  text: z.string().optional(),
  value: z.int().min(0).optional(),
})

/**
 * Schema for any part, told apart by its `kind`.
 */
export const PartSchema = z.discriminatedUnion('kind', [
  NotePartSchema,
  CheckPartSchema,
  TriggerPartSchema,
  EffectPartSchema,
  DisarmPartSchema,
  ItemPartSchema,
])

/**
 * One piece of structured detail inside a feature.
 */
export type Part = z.infer<typeof PartSchema>

/**
 * The kinds of part that exist.
 */
export type PartKind = Part['kind']

/**
 * Every kind of part, in the order they are offered when adding one.
 * Derived from the schema, so it cannot drift from it.
 */
export const PART_KINDS: readonly PartKind[] = PartSchema.options.map(
  (option) => option.shape.kind.value,
)
