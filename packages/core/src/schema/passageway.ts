import { z } from 'zod'
import { IdSchema, type Id } from './primitives'

/**
 * The kinds of danger a sign can hint at in the room it describes.
 */
export const SIGN_HINTS = ['encounter', 'roomTrap'] as const

/**
 * Schema for a sign: a clue about the connected room, seen from one end of a passageway.
 *
 * @argument text The description shown to the players, which may be empty.
 * @argument hints The dangers this sign gives away about the connected room.
 */
export const SignSchema = z.strictObject({
  text: z.string(),
  hints: z.array(z.enum(SIGN_HINTS)),
})

/**
 * A clue about the connected room, seen from one end of a passageway.
 */
export type Sign = z.infer<typeof SignSchema>

/**
 * Schema for one end of a passageway.
 *
 * @argument roomId The room this end attaches to, which is also the room where the sign is shown.
 * @argument sign What the occupants of that room can learn about the room at the other end.
 */
export const PassageEndSchema = z.strictObject({
  roomId: IdSchema,
  sign: SignSchema,
})

/**
 * One end of a passageway.
 */
export type PassageEnd = z.infer<typeof PassageEndSchema>

/**
 * Schema for a passageway, which connects exactly two different rooms.
 * Its direction is not stored, because it is derived from the rooms' grid cells.
 *
 * @argument id The unique identifier of the passageway.
 * @argument ends The two ends, in no particular order.
 */
export const PassagewaySchema = z
  .strictObject({
    id: IdSchema,
    ends: z.tuple([PassageEndSchema, PassageEndSchema]),
  })
  .refine(({ ends }) => ends[0].roomId !== ends[1].roomId, {
    message: 'A passageway must connect two different rooms',
    path: ['ends'],
  })

/**
 * A connection between exactly two different rooms.
 */
export type Passageway = z.infer<typeof PassagewaySchema>

/**
 * Returns whether a passageway attaches to the given room.
 *
 * @param passage The passageway to check.
 * @param roomId The room to look for.
 * @returns True if either end of the passageway is in that room.
 */
export function passageConnects(passage: Passageway, roomId: Id): boolean {
  return passage.ends.some((end) => end.roomId === roomId)
}

/**
 * Returns the end of a passageway on the opposite side from the given room.
 *
 * @param passage The passageway to inspect.
 * @param roomId The room whose far side is wanted.
 * @returns The end at the other room, or undefined if the passageway does not attach to the given room.
 */
export function otherEnd(passage: Passageway, roomId: Id): PassageEnd | undefined {
  const [first, second] = passage.ends
  if (first.roomId === roomId) return second
  if (second.roomId === roomId) return first
  return undefined
}

/**
 * Returns the end of a passageway that is attached to the given room, which is where that room's
 * sign for the passageway is stored.
 *
 * @param passage The passageway to inspect.
 * @param roomId The room whose end is wanted.
 * @returns The end in that room, or undefined if the passageway does not attach to it.
 */
export function endAt(passage: Passageway, roomId: Id): PassageEnd | undefined {
  return passage.ends.find((end) => end.roomId === roomId)
}
