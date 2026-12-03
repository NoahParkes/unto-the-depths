import { cellKey, directionBetween } from '../grid'
import { findUnreachableRoomIds } from '../queries/graph'
import type { Dungeon } from '../schema/dungeon'
import { filterByRepeatedKey } from '../util/duplicates'
import { getOwn } from '../util/records'
import { createIssue, type ValidationIssue } from './issue'

/**
 * Checks that every passageway end attaches to a room that exists.
 *
 * @param dungeon The dungeon to check.
 * @returns One issue for each passageway end attached to a missing room.
 */
export function checkPassageRooms(dungeon: Dungeon): ValidationIssue[] {
  const issues: ValidationIssue[] = []
  for (const [key, passage] of Object.entries(dungeon.passageways)) {
    passage.ends.forEach((end, index) => {
      if (getOwn(dungeon.rooms, end.roomId) === undefined) {
        const message = `Passageway '${key}' leads to '${end.roomId}', which does not exist`
        issues.push(
          createIssue('passage-unknown-room', message, [
            'passageways',
            key,
            'ends',
            index,
            'roomId',
          ]),
        )
      }
    })
  }
  return issues
}

/**
 * Checks that every passageway joins two rooms on orthogonally neighbouring grid cells.
 * Passageways attached to missing rooms are left to {@link checkPassageRooms}.
 *
 * @param dungeon The dungeon to check.
 * @returns One issue for each passageway whose rooms are not neighbours.
 */
export function checkPassageAdjacency(dungeon: Dungeon): ValidationIssue[] {
  const issues: ValidationIssue[] = []
  for (const [key, passage] of Object.entries(dungeon.passageways)) {
    const [first, second] = passage.ends
    const roomA = getOwn(dungeon.rooms, first.roomId)
    const roomB = getOwn(dungeon.rooms, second.roomId)
    if (roomA && roomB && directionBetween(roomA.cell, roomB.cell) === undefined) {
      const message = `Passageway '${key}' joins rooms that are not on neighbouring cells`
      issues.push(createIssue('passage-not-adjacent', message, ['passageways', key]))
    }
  }
  return issues
}

/**
 * Checks that no two passageways join the same pair of rooms.
 *
 * @param dungeon The dungeon to check.
 * @returns One issue for every passageway that duplicates another.
 */
export function checkPassageDuplicates(dungeon: Dungeon): ValidationIssue[] {
  const entries = Object.entries(dungeon.passageways).map(([key, passage]) => ({
    key,
    pair: JSON.stringify(passage.ends.map((end) => end.roomId).sort()),
  }))
  return filterByRepeatedKey(entries, (entry) => entry.pair).map((entry) => {
    const message = `Passageway '${entry.key}' joins the same rooms as another passageway`
    return createIssue('passage-duplicate', message, ['passageways', entry.key])
  })
}

/**
 * Checks that no two rooms occupy the same grid cell.
 *
 * @param dungeon The dungeon to check.
 * @returns One issue for every room that shares its cell with another.
 */
export function checkRoomOverlap(dungeon: Dungeon): ValidationIssue[] {
  return filterByRepeatedKey(Object.entries(dungeon.rooms), ([, room]) => cellKey(room.cell)).map(
    ([key]) =>
      createIssue('room-overlap', `Room '${key}' shares its cell with another room`, [
        'rooms',
        key,
        'cell',
      ]),
  )
}

/**
 * Checks that every room can be reached from the entrance by following passageways.
 * This is only a warning, because a work-in-progress dungeon may legitimately have loose rooms.
 * The check is skipped when the entrance does not exist, since the room order check reports that.
 *
 * @param dungeon The dungeon to check.
 * @returns One warning for each room with no route from the entrance.
 */
/**
 * Checks that every room can be reached from the entrance by following passageways.
 * This is only a warning, because a work-in-progress dungeon may legitimately have loose rooms.
 *
 * @param dungeon The dungeon to check.
 * @returns One warning for each room with no route from the entrance.
 */
export function checkReachability(dungeon: Dungeon): ValidationIssue[] {
  return findUnreachableRoomIds(dungeon).map((roomId) =>
    createIssue('room-unreachable', `Room '${roomId}' cannot be reached from the entrance`, [
      'rooms',
      roomId,
    ]),
  )
}
