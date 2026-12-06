import {
  DIRECTIONS,
  addRoomInDirection,
  createSequentialIdGenerator,
  findPassagesOfRoom,
  formatRoomFlags,
  getOwn,
  getRoomFlags,
  getRoomNumber,
  lineBetween,
  otherEnd,
  requireRoom,
  type Direction,
  type Dungeon,
  type Id,
  type Room,
} from '@utd/core'

/**
 * The words for each direction.
 */
export const DIRECTION_NAMES: Readonly<Record<Direction, string>> = {
  N: 'north',
  E: 'east',
  S: 'south',
  W: 'west',
}

/**
 * What a room with no title is called.
 */
export const UNTITLED_ROOM = 'Untitled room'

/**
 * Gives the name to show for a room.
 *
 * @param room Anything with a title, such as a room.
 * @returns The title, or {@link UNTITLED_ROOM} if it is empty or only spaces.
 */
export function roomTitle(room: Pick<Room, 'title'>): string {
  const title = room.title.trim()
  return title === '' ? UNTITLED_ROOM : title
}

/**
 * A passageway leaving a room, seen from that room.
 *
 * @argument direction The way the passageway runs from the room.
 * @argument roomId The room at the other end.
 * @argument passageId The passageway.
 * @argument distance How many cells away the other room is.
 */
export interface Connection {
  readonly direction: Direction
  readonly roomId: Id
  readonly passageId: Id
  readonly distance: number
}

/**
 * Lists the passageways leaving a room, in the order north, east, south, west.
 *
 * @param dungeon The dungeon to read.
 * @param roomId The room.
 * @returns The connections. Empty if the room has no passageways.
 * @throws {RangeError} If the room does not exist.
 */
export function connectionsOf(dungeon: Dungeon, roomId: Id): Connection[] {
  const from = requireRoom(dungeon, roomId)
  const connections: Connection[] = []
  for (const passage of findPassagesOfRoom(dungeon, roomId)) {
    const end = otherEnd(passage, roomId)
    const to = end === undefined ? undefined : getOwn(dungeon.rooms, end.roomId)
    const line = to === undefined ? undefined : lineBetween(from.cell, to.cell)
    if (to !== undefined && line !== undefined) {
      connections.push({
        direction: line.direction,
        roomId: to.id,
        passageId: passage.id,
        distance: line.distance,
      })
    }
  }
  return connections.sort(
    (a, b) => DIRECTIONS.indexOf(a.direction) - DIRECTIONS.indexOf(b.direction),
  )
}

/**
 * Finds the passageway leaving a room in one direction.
 *
 * @param dungeon The dungeon to read.
 * @param roomId The room.
 * @param direction The direction.
 * @returns The connection, or undefined if no passageway leaves that way.
 * @throws {RangeError} If the room does not exist.
 */
export function connectionInDirection(
  dungeon: Dungeon,
  roomId: Id,
  direction: Direction,
): Connection | undefined {
  return connectionsOf(dungeon, roomId).find((connection) => connection.direction === direction)
}

/**
 * What adding a room in a direction would do.
 *
 * - `create`: a new room and a passageway to it would be added.
 * - `connect`: a passageway to the existing, unconnected room at `roomId` would be added.
 * - `none`: nothing can be added, because the way is already connected or is blocked.
 */
export type AddPreview =
  | { readonly kind: 'create' }
  | { readonly kind: 'connect'; readonly roomId: Id }
  | { readonly kind: 'none' }

/**
 * Works out what adding a room in a direction would do, without changing anything, so the interface
 * can offer only the moves that can happen.
 *
 * @param dungeon The dungeon to read.
 * @param roomId The room to add from.
 * @param direction The direction.
 * @returns What would happen.
 * @throws {RangeError} If the room does not exist.
 */
export function previewAddRoom(dungeon: Dungeon, roomId: Id, direction: Direction): AddPreview {
  const probe = addRoomInDirection(
    { newId: createSequentialIdGenerator('preview') },
    dungeon,
    roomId,
    direction,
  )
  switch (probe.outcome.kind) {
    case 'created':
      return { kind: 'create' }
    case 'connected':
      return { kind: 'connect', roomId: probe.outcome.roomId }
    default:
      return { kind: 'none' }
  }
}

/**
 * Describes a room for the map.
 *
 * @argument number The room's number, where 1 is the entrance.
 * @argument title The name to show.
 * @argument flags The markers beside the name, such as `(D,T)`, or an empty string.
 * @argument extras Everything else worth saying: whether it is the entrance, its dangers, whether it can be reached, and its exits.
 * @argument text The whole description as one sentence for assistive technology.
 */
export interface RoomDescription {
  readonly number: number
  readonly title: string
  readonly flags: string
  readonly extras: string
  readonly text: string
}

/**
 * Describes a room in words.
 *
 * @param dungeon The dungeon to read.
 * @param roomId The room.
 * @param unreachable The rooms that cannot be reached from the entrance.
 * @returns The description.
 * @throws {RangeError} If the room does not exist.
 */
export function describeRoom(
  dungeon: Dungeon,
  roomId: Id,
  unreachable: ReadonlySet<Id>,
): RoomDescription {
  const room = requireRoom(dungeon, roomId)
  const number = getRoomNumber(dungeon, roomId)
  const title = roomTitle(room)
  const roomFlags = getRoomFlags(room)
  const flags = formatRoomFlags(roomFlags)

  const parts: string[] = []
  if (number === 1) parts.push('Entrance.')

  const dangers: string[] = []
  if (roomFlags.dark) dangers.push('dark')
  if (roomFlags.trap) dangers.push('room trap')
  if (roomFlags.encounter) dangers.push('encounter')
  if (dangers.length > 0) {
    const sentence = dangers.join(', ')
    parts.push(`${sentence.charAt(0).toUpperCase()}${sentence.slice(1)}.`)
  }

  if (unreachable.has(roomId)) parts.push('Not reachable from the entrance.')

  const exits = connectionsOf(dungeon, roomId)
  parts.push(
    exits.length === 0
      ? 'No exits.'
      : `Exits: ${exits.map((exit) => DIRECTION_NAMES[exit.direction]).join(', ')}.`,
  )

  const extras = parts.join(' ')
  const text = `Room ${number}: ${title}${flags === '' ? '' : ` ${flags}`}. ${extras}`
  return { number, title, flags, extras, text }
}
