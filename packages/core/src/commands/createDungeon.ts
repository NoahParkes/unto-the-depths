import { createBlankOverview, createBlankRoom } from '../factories'
import type { Cell } from '../grid'
import { assertHostilityTier } from '../ruleset/hostility'
import type { Dungeon } from '../schema/dungeon'
import { CURRENT_SCHEMA_VERSION } from '../schema/version'
import type { CommandContext } from './context'

/**
 * The hostility tier given to a new dungeon unless another is chosen.
 */
export const DEFAULT_HOSTILITY_TIER = 1

/**
 * The grid cell of a new dungeon's entrance room.
 */
const ENTRANCE_CELL: Cell = { col: 0, row: 0 }

/**
 * Choices for a new dungeon.
 *
 * @argument title The dungeon's name. Empty by default, and the interface shows a placeholder.
 * @argument hostilityTier The hostility tier, from 0 (First Day) to 5.
 */
export interface CreateDungeonOptions {
  readonly title?: string
  readonly hostilityTier?: number
}

/**
 * Creates a new dungeon containing a single empty entrance room, which is room 1.
 * The dungeon's ID is generated first, then the entrance room's.
 *
 * @param context The services the command depends on.
 * @param options Choices for the new dungeon.
 * @returns The new dungeon, which always passes validation.
 * @throws {RangeError} If the hostility tier is not valid.
 */
export function createDungeon(
  context: CommandContext,
  options: CreateDungeonOptions = {},
): Dungeon {
  const hostilityTier = options.hostilityTier ?? DEFAULT_HOSTILITY_TIER
  assertHostilityTier(hostilityTier)

  const id = context.newId()
  const entrance = createBlankRoom(context.newId(), ENTRANCE_CELL)

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    id,
    title: options.title ?? '',
    hostilityTier,
    overview: createBlankOverview(),
    roomOrder: [entrance.id],
    rooms: { [entrance.id]: entrance },
    passageways: {},
  }
}
