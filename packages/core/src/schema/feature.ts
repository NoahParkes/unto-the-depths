import { z } from 'zod'
import { PartSchema } from './part'
import { IdSchema } from './primitives'

/**
 * Schema for a reference to a creature in an encounter.
 * Until statblocks exist only the name is used.
 *
 * @argument name The creature's name.
 * @argument count How many of them appear, treated as one when absent.
 * @argument creatureId The statblock this refers to, once statblocks exist and it is linked.
 */
export const CreatureRefSchema = z.strictObject({
  name: z.string().min(1),
  count: z.int().min(1).optional(),
  creatureId: IdSchema.optional(),
})

/**
 * A reference to a creature in an encounter.
 */
export type CreatureRef = z.infer<typeof CreatureRefSchema>

/**
 * Fields shared by every kind of feature.
 *
 * @argument id The unique identifier of the feature.
 * @argument title The feature's name, which may be empty while it is being edited.
 * @argument text The description shown to the players, which may be empty.
 * @argument parts The structured details attached to the feature, in display order.
 */
const featureBase = {
  id: IdSchema,
  title: z.string(),
  text: z.string(),
  parts: z.array(PartSchema),
}

/**
 * Schema for an encounter with creatures, such as an NPC or a pack of monsters.
 *
 * @argument creatures The creatures that take part in the encounter.
 */
export const EncounterFeatureSchema = z.strictObject({
  ...featureBase,
  kind: z.literal('encounter'),
  creatures: z.array(CreatureRefSchema),
})

/**
 * Schema for a trap that is part of the room itself, such as a spike pit.
 *
 * @argument hidden The number of successes needed on the explore check to spot the trap.
 */
export const RoomTrapFeatureSchema = z.strictObject({
  ...featureBase,
  kind: z.literal('roomTrap'),
  hidden: z.int().min(1),
})

/**
 * Schema for any other descriptive feature of a room, which may itself be trapped.
 *
 * @argument trapped Whether this detail is booby-trapped, such as a chest with a trapped lock.
 */
export const DetailFeatureSchema = z.strictObject({
  ...featureBase,
  kind: z.literal('detail'),
  trapped: z.boolean(),
})

/**
 * Schema for any feature, told apart by its `kind`.
 */
export const FeatureSchema = z.discriminatedUnion('kind', [
  EncounterFeatureSchema,
  RoomTrapFeatureSchema,
  DetailFeatureSchema,
])

/**
 * One lettered entry in a room.
 */
export type Feature = z.infer<typeof FeatureSchema>

/**
 * The kinds of feature that exist.
 */
export type FeatureKind = Feature['kind']

/**
 * Every kind of feature, in the order they are offered when adding one.
 * Derived from the schema, so it cannot drift from it.
 */
export const FEATURE_KINDS: readonly FeatureKind[] = FeatureSchema.options.map(
  (option) => option.shape.kind.value,
)
