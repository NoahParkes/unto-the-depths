import { z } from 'zod'
import { FeatureSchema } from './feature'
import { CellSchema, IdSchema } from './primitives'

/**
 * Schema for a room: a discrete location in the dungeon.
 * The room's number and its (E) and (T) flags are not stored, because they are derived.
 *
 * @argument id The unique identifier of the room.
 * @argument title The room's name, which may be empty while it is being edited.
 * @argument description The basic description read out when the party first enters.
 * @argument dark Whether the room is without light, shown as (D).
 * @argument cell The room's position on the dungeon grid.
 * @argument features The room's features, in stored order. Display order is derived from the rules.
 */
export const RoomSchema = z.strictObject({
  id: IdSchema,
  title: z.string(),
  description: z.string(),
  dark: z.boolean(),
  cell: CellSchema,
  features: z.array(FeatureSchema),
})

/**
 * A discrete location in the dungeon.
 */
export type Room = z.infer<typeof RoomSchema>
