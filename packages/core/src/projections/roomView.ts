import { DIRECTIONS, directionBetween, type Direction } from '../grid'
import { findPassagesOfRoom, getRoomNumber, requireRoom } from '../queries/rooms'
import { sortFeaturesForDisplay } from '../ruleset/featureOrder'
import { formatRoomFlags, getRoomFlags, type RoomFlags } from '../ruleset/roomFlags'
import type { Dungeon } from '../schema/dungeon'
import type { Feature } from '../schema/feature'
import { endAt, otherEnd, type Sign } from '../schema/passageway'
import type { Id } from '../schema/primitives'
import type { Room } from '../schema/room'
import { toAlphabeticLabel } from '../util/text'
import { DIRECTION_NAMES, SIGN_LABEL, featureLabel } from './labels'

/**
 * A feature as it appears in a room's list.
 *
 * @argument type Always `feature`, which tells it apart from a sign.
 * @argument letter The entry's letter within the room, such as `A`.
 * @argument label Encounter, Room Trap or Detail Trap, or undefined for a plain detail.
 * @argument feature The feature itself.
 */
export interface FeatureEntry {
  readonly type: 'feature'
  readonly letter: string
  readonly label: string | undefined
  readonly feature: Feature
}

/**
 * A sign as it appears in a room's list: the clue this room offers about a connected room.
 *
 * @argument type Always `sign`, which tells it apart from a feature.
 * @argument letter The entry's letter within the room, such as `D`.
 * @argument label Always `Sign`.
 * @argument direction The direction of the connected room from this room.
 * @argument directionName The direction as adventures print it, such as `West`.
 * @argument passageId The passageway this sign belongs to.
 * @argument leadsToRoomId The room at the other end.
 * @argument leadsTo The number of the room at the other end.
 * @argument sign The sign as seen from this room, which may have no text.
 */
export interface SignEntry {
  readonly type: 'sign'
  readonly letter: string
  readonly label: string
  readonly direction: Direction
  readonly directionName: string
  readonly passageId: Id
  readonly leadsToRoomId: Id
  readonly leadsTo: number
  readonly sign: Sign
}

/**
 * One lettered line in a room's list.
 */
export type RoomEntry = FeatureEntry | SignEntry

/**
 * Everything needed to show a room, with the display rules already applied.
 *
 * @argument roomId The room's ID.
 * @argument number The room's number, where 1 is the entrance.
 * @argument isEntrance Whether this is the entrance room.
 * @argument title The room's name.
 * @argument description The basic description read out when the party first enters.
 * @argument flags The darkness, trap and encounter flags.
 * @argument entries The lettered features followed by the lettered signs.
 */
export interface RoomView {
  readonly roomId: Id
  readonly number: number
  readonly isEntrance: boolean
  readonly title: string
  readonly description: string
  readonly flags: RoomFlags
  readonly entries: readonly RoomEntry[]
}

/**
 * A sign entry that has not been given its letter yet.
 */
type SignDraft = Omit<SignEntry, 'letter'>

/**
 * Tells a feature entry from a sign entry.
 *
 * @param entry The entry to test.
 * @returns True if the entry is a feature.
 */
export function isFeatureEntry(entry: RoomEntry): entry is FeatureEntry {
  return entry.type === 'feature'
}

/**
 * Tells a sign entry from a feature entry.
 *
 * @param entry The entry to test.
 * @returns True if the entry is a sign.
 */
export function isSignEntry(entry: RoomEntry): entry is SignEntry {
  return entry.type === 'sign'
}

/**
 * Returns whether a sign has been left empty: no text apart from spaces, and no hints.
 *
 * @param sign The sign to test.
 * @returns True if the author has written nothing in the sign.
 */
function isBlankSign(sign: Sign): boolean {
  return sign.text.trim() === '' && sign.hints.length === 0
}

/**
 * Builds the signs of a room, one for each passageway attached to it, in clockwise order from north.
 *
 * @param dungeon The dungeon the room belongs to.
 * @param room The room whose signs are wanted.
 * @param hideBlankSigns Whether to leave out signs the author has left empty.
 * @returns The signs, without letters.
 * @throws {RangeError} If a passageway joins rooms that are not on neighbouring cells.
 */
function collectSigns(dungeon: Dungeon, room: Room, hideBlankSigns: boolean): SignDraft[] {
  const signs = findPassagesOfRoom(dungeon, room.id).map((passage): SignDraft => {
    const here = endAt(passage, room.id)
    const there = otherEnd(passage, room.id)
    if (here === undefined || there === undefined) {
      throw new RangeError(`Passageway '${passage.id}' does not attach to room '${room.id}'`)
    }

    const target = requireRoom(dungeon, there.roomId)
    const direction = directionBetween(room.cell, target.cell)
    if (direction === undefined) {
      throw new RangeError(
        `Passageway '${passage.id}' joins rooms that are not on neighbouring cells`,
      )
    }

    return {
      type: 'sign',
      label: SIGN_LABEL,
      direction,
      directionName: DIRECTION_NAMES[direction],
      passageId: passage.id,
      leadsToRoomId: target.id,
      leadsTo: getRoomNumber(dungeon, target.id),
      sign: here.sign,
    }
  })
  const shown = hideBlankSigns ? signs.filter((entry) => !isBlankSign(entry.sign)) : signs
  return shown.sort((a, b) => DIRECTIONS.indexOf(a.direction) - DIRECTIONS.indexOf(b.direction))
}

/**
 * Builds the view of one room: its number, flags and text, and a single lettered list of its
 * features (encounters, then room traps, then details) followed by its signs (clockwise from north).
 * The dungeon is expected to have passed validation.
 *
 * @param dungeon The dungeon the room belongs to. It is not modified.
 * @param roomId The room to build the view of.
 * @param options Choices for how the view is built.
 * @returns The room's view.
 * @throws {RangeError} If the room does not exist, or a passageway joins rooms that are not on neighbouring cells.
 */
export function buildRoomView(
  dungeon: Dungeon,
  roomId: Id,
  options: RoomViewOptions = {},
): RoomView {
  const room = requireRoom(dungeon, roomId)
  const number = getRoomNumber(dungeon, room.id)

  const entries: RoomEntry[] = []
  for (const feature of sortFeaturesForDisplay(room.features)) {
    entries.push({
      type: 'feature',
      letter: toAlphabeticLabel(entries.length),
      label: featureLabel(feature),
      feature,
    })
  }
  for (const sign of collectSigns(dungeon, room, options.hideBlankSigns === true)) {
    entries.push({ ...sign, letter: toAlphabeticLabel(entries.length) })
  }

  return {
    roomId: room.id,
    number,
    isEntrance: number === 1,
    title: room.title,
    description: room.description,
    flags: getRoomFlags(room),
    entries,
  }
}

/**
 * Builds the view of every room, in room number order.
 *
 * @param dungeon The dungeon to read. It is not modified.
 * @param options Choices for how the views are built.
 * @returns One view per room, with the entrance first.
 * @throws {RangeError} If a passageway joins rooms that are not on neighbouring cells.
 */
export function buildDungeonViews(dungeon: Dungeon, options: RoomViewOptions = {}): RoomView[] {
  return dungeon.roomOrder.map((roomId) => buildRoomView(dungeon, roomId, options))
}

/**
 * Formats a room's heading the way adventures print it, such as `1. Slimy Crossroads (D,T)`.
 * Parts that are empty are left out.
 *
 * @param view The room, or any object with its number, title and flags.
 * @returns The heading as a single line.
 */
export function formatRoomHeading(view: Pick<RoomView, 'number' | 'title' | 'flags'>): string {
  return [`${view.number}.`, view.title, formatRoomFlags(view.flags)]
    .filter((part) => part !== '')
    .join(' ')
}

/**
 * Choices for how a view is built.
 *
 * @argument hideBlankSigns Leave out signs that have no text and no hints, and do not give them
 * letters. Readers and exports use this, because a connection the author wrote nothing about is not
 * printed. Editors leave it off so every connection can be filled in.
 */
export interface RoomViewOptions {
  readonly hideBlankSigns?: boolean | undefined
}
