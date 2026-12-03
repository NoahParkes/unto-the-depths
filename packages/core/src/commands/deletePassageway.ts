import { findUnreachableRoomIds } from '../queries/graph'
import { requirePassageway } from '../queries/rooms'
import type { Dungeon } from '../schema/dungeon'
import type { Id } from '../schema/primitives'
import { withoutPassageway } from './helpers'

/**
 * What {@link deletePassageway} did. Both rooms are kept.
 * `unreachableRoomIds` lists rooms that can no longer be reached from the entrance,
 * so the interface can warn the user.
 */
export interface DeletePassagewayOutcome {
  readonly kind: 'deleted'
  readonly passageId: Id
  readonly roomIds: readonly [Id, Id]
  readonly unreachableRoomIds: readonly Id[]
}

/**
 * The result of deleting a passageway.
 *
 * @argument dungeon The updated dungeon.
 * @argument outcome What happened, for the interface to report to the user.
 */
export interface DeletePassagewayResult {
  readonly dungeon: Dungeon
  readonly outcome: DeletePassagewayOutcome
}

/**
 * Deletes a passageway, which disconnects its two rooms but keeps them.
 *
 * @param dungeon The dungeon to change. It is not modified.
 * @param passageId The passageway to delete.
 * @returns The updated dungeon and what happened.
 * @throws {RangeError} If there is no passageway with the given ID.
 */
export function deletePassageway(dungeon: Dungeon, passageId: Id): DeletePassagewayResult {
  const passage = requirePassageway(dungeon, passageId)
  const updated = withoutPassageway(dungeon, passageId)
  return {
    dungeon: updated,
    outcome: {
      kind: 'deleted',
      passageId,
      roomIds: [passage.ends[0].roomId, passage.ends[1].roomId],
      unreachableRoomIds: findUnreachableRoomIds(updated),
    },
  }
}
