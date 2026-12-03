import type { Dungeon } from '../schema/dungeon'
import { SignSchema, type Passageway, type Sign } from '../schema/passageway'
import type { Id } from '../schema/primitives'
import { applyPatch, type Patch } from '../util/records'
import { assertSchema } from '../validation/assertSchema'
import { withUpdatedPassageway } from './helpers'

/**
 * The fields of a sign that can be edited.
 */
export const SIGN_EDITABLE_FIELDS = ['text', 'hints'] as const

/**
 * New values for a sign. Fields that are left out stay as they are. The hints list is replaced as a
 * whole, and a new list always counts as a change even when its contents are the same.
 */
export type SignPatch = Patch<Sign, (typeof SIGN_EDITABLE_FIELDS)[number]>

/**
 * Edits the sign at one end of a passageway: the clue shown in that end's room about the room at
 * the other end.
 *
 * @param dungeon The dungeon to change. It is not modified.
 * @param passageId The passageway the sign belongs to.
 * @param roomId The room the sign is shown in, which must be at one end of the passageway.
 * @param patch The new values.
 * @returns The updated dungeon, which is the very same object when nothing changed.
 * @throws {RangeError} If the passageway does not exist, the room is not at either end of it, or a value would make the sign invalid.
 */
export function updateSign(dungeon: Dungeon, passageId: Id, roomId: Id, patch: SignPatch): Dungeon {
  return withUpdatedPassageway(dungeon, passageId, (passage): Passageway => {
    const [first, second] = passage.ends
    if (first.roomId !== roomId && second.roomId !== roomId) {
      throw new RangeError(`Passageway '${passageId}' does not attach to room '${roomId}'`)
    }

    const isFirst = first.roomId === roomId
    const end = isFirst ? first : second
    const sign = applyPatch(end.sign, patch, SIGN_EDITABLE_FIELDS)
    if (sign === end.sign) return passage

    assertSchema(SignSchema, sign, 'sign')
    const updatedEnd = { ...end, sign }
    return { ...passage, ends: isFirst ? [updatedEnd, second] : [first, updatedEnd] }
  })
}
