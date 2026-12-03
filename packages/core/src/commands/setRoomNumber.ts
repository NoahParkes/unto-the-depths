import { getRoomIdAtNumber, getRoomNumber } from '../queries/rooms'
import type { Dungeon } from '../schema/dungeon'
import type { Id } from '../schema/primitives'
import { swapItems } from '../util/arrays'
import { clamp } from '../util/numbers'
import { withRoomOrder } from './helpers'

/**
 * What {@link setRoomNumber} did.
 *
 * - `rejected`: the requested number was not a whole number of at least 1, so nothing changed.
 * - `unchanged`: the room already had the number (after any clamping), so nothing changed.
 * - `moved`: the room took the number and swapped places with the room that had it.
 *
 * For `moved`, `entranceChanged` is true whenever room 1 now belongs to a different room, which
 * happens both when a room is given number 1 and when room 1 is given another number.
 */
export type SetRoomNumberOutcome =
  | { readonly kind: 'rejected'; readonly roomId: Id }
  | { readonly kind: 'unchanged'; readonly roomId: Id; readonly number: number }
  | {
      readonly kind: 'moved'
      readonly roomId: Id
      readonly number: number
      readonly previousNumber: number
      readonly swappedWithId: Id
      readonly clamped: boolean
      readonly entranceChanged: boolean
    }

/**
 * The result of setting a room's number.
 *
 * @argument dungeon The updated dungeon. This is the very same object as the input when nothing changed.
 * @argument outcome What happened, for the interface to report to the user.
 */
export interface SetRoomNumberResult {
  readonly dungeon: Dungeon
  readonly outcome: SetRoomNumberOutcome
}

/**
 * Gives a room a number, swapping places with the room that currently has that number.
 * A number above the room count is limited to the highest number. A number that is not a whole
 * number of at least 1 is rejected. Room 1 is always the entrance.
 *
 * @param dungeon The dungeon to change. It is not modified.
 * @param roomId The room to renumber.
 * @param requested The number the user asked for.
 * @returns The updated dungeon and what happened.
 * @throws {RangeError} If the room is not in the dungeon.
 */
export function setRoomNumber(
  dungeon: Dungeon,
  roomId: Id,
  requested: number,
): SetRoomNumberResult {
  const previousNumber = getRoomNumber(dungeon, roomId)

  if (!Number.isInteger(requested) || requested < 1) {
    return { dungeon, outcome: { kind: 'rejected', roomId } }
  }

  const number = clamp(requested, 1, dungeon.roomOrder.length)
  if (number === previousNumber) {
    return { dungeon, outcome: { kind: 'unchanged', roomId, number } }
  }

  const swappedWithId = getRoomIdAtNumber(dungeon, number)
  const roomOrder = swapItems(dungeon.roomOrder, previousNumber - 1, number - 1)
  return {
    dungeon: withRoomOrder(dungeon, roomOrder),
    outcome: {
      kind: 'moved',
      roomId,
      number,
      previousNumber,
      swappedWithId,
      clamped: number !== requested,
      entranceChanged: previousNumber === 1 || number === 1,
    },
  }
}
