import { z } from 'zod'
import { PassagewaySchema } from './passageway'
import { IdSchema } from './primitives'
import { RoomSchema } from './room'
import { CURRENT_SCHEMA_VERSION } from './version'

/**
 * The lowest hostility tier. Tier 0 is the special First Day tier for introductory adventures.
 */
export const MIN_HOSTILITY_TIER = 0

/**
 * The highest hostility tier, shown in the rulebook as V.
 */
export const MAX_HOSTILITY_TIER = 5

/**
 * Schema for a special rule that applies to the whole dungeon, such as "The Rats Guide It".
 *
 * @argument id The unique identifier of the rule.
 * @argument title The rule's name, which may be empty while it is being edited.
 * @argument text The rule's description, which may be empty.
 */
export const SpecialRuleSchema = z.strictObject({
  id: IdSchema,
  title: z.string(),
  text: z.string(),
})

/**
 * A special rule that applies to the whole dungeon.
 */
export type SpecialRule = z.infer<typeof SpecialRuleSchema>

/**
 * Schema for the introductory material that precedes a dungeon's rooms.
 *
 * @argument premise The opening story that sets the scene.
 * @argument adapting Suggestions for adapting the dungeon to other settings.
 * @argument specialRules The rules that apply throughout the dungeon.
 */
export const OverviewSchema = z.strictObject({
  premise: z.string(),
  adapting: z.string(),
  specialRules: z.array(SpecialRuleSchema),
})

/**
 * The introductory material that precedes a dungeon's rooms.
 */
export type Overview = z.infer<typeof OverviewSchema>

/**
 * Schema for a whole dungeon document, which is the unit that is edited, saved and exported.
 * Rooms are numbered by their position in `roomOrder`, and the first room is the entrance.
 * Checks that span several entities, such as references between rooms, are not made here.
 *
 * @argument schemaVersion The document format version, always the current one by the time a document is validated.
 * @argument id The unique identifier of the dungeon.
 * @argument title The dungeon's name, which may be empty while it is being edited.
 * @argument hostilityTier The dungeon's hostility tier, from 0 (First Day) to 5.
 * @argument overview The introductory material shown before the rooms.
 * @argument roomOrder The room IDs in number order: index 0 is room 1, which is the entrance.
 * @argument rooms Every room in the dungeon, keyed by its ID.
 * @argument passageways Every passageway in the dungeon, keyed by its ID.
 */
export const DungeonSchema = z.strictObject({
  schemaVersion: z.literal(CURRENT_SCHEMA_VERSION),
  id: IdSchema,
  title: z.string(),
  hostilityTier: z.int().min(MIN_HOSTILITY_TIER).max(MAX_HOSTILITY_TIER),
  overview: OverviewSchema,
  roomOrder: z.array(IdSchema).min(1),
  rooms: z.record(IdSchema, RoomSchema),
  passageways: z.record(IdSchema, PassagewaySchema),
})

/**
 * A whole dungeon document.
 */
export type Dungeon = z.infer<typeof DungeonSchema>
