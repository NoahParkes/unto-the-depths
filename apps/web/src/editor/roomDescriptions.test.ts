import {
  addRoomInDirection,
  createDungeon,
  createSequentialIdGenerator,
  getEntranceId,
  type Direction,
  type Dungeon,
} from '@utd/core'
import { describe, expect, it } from 'vitest'
import {
  connectionInDirection,
  connectionsOf,
  describeRoom,
  previewAddRoom,
  roomTitle,
} from './roomDescriptions.ts'

/**
 * Builds a dungeon by adding one room after another, each from the room added before it.
 *
 * @param moves The directions to go in, starting from the entrance.
 * @returns The dungeon and the IDs of its rooms in the order they were made, the entrance first.
 */
function chain(...moves: Direction[]): { dungeon: Dungeon; ids: string[] } {
  const context = { newId: createSequentialIdGenerator('x') }
  let dungeon = createDungeon(context)
  let current = getEntranceId(dungeon)
  const ids = [current]
  for (const move of moves) {
    const result = addRoomInDirection(context, dungeon, current, move)
    dungeon = result.dungeon
    current = result.outcome.roomId
    ids.push(current)
  }
  return { dungeon, ids }
}

describe('roomTitle', () => {
  it('gives the title, or a name for an untitled room', () => {
    expect(roomTitle({ title: ' Crossroads ' })).toBe('Crossroads')
    expect(roomTitle({ title: '' })).toBe('Untitled room')
    expect(roomTitle({ title: '  ' })).toBe('Untitled room')
  })
})

describe('connectionsOf', () => {
  it('lists the passageways leaving a room, ordered north, east, south, west', () => {
    const { dungeon, ids } = chain('E', 'S')
    const [entrance, second, third] = ids

    expect(connectionsOf(dungeon, entrance ?? '').map((c) => [c.direction, c.roomId])).toEqual([
      ['E', second],
    ])
    expect(connectionsOf(dungeon, second ?? '').map((c) => [c.direction, c.roomId])).toEqual([
      ['S', third],
      ['W', entrance],
    ])
  })

  it('finds the passageway in a direction, or none', () => {
    const { dungeon, ids } = chain('E')
    const entrance = ids[0] ?? ''

    expect(connectionInDirection(dungeon, entrance, 'E')?.roomId).toBe(ids[1])
    expect(connectionInDirection(dungeon, entrance, 'N')).toBeUndefined()
  })
})

describe('previewAddRoom', () => {
  it('offers to create a room in every direction from a lone room', () => {
    const { dungeon, ids } = chain()
    for (const direction of ['N', 'E', 'S', 'W'] as const) {
      expect(previewAddRoom(dungeon, ids[0] ?? '', direction)).toEqual({ kind: 'create' })
    }
  })

  it('offers nothing where a room is already connected', () => {
    const { dungeon, ids } = chain('E')
    expect(previewAddRoom(dungeon, ids[0] ?? '', 'E')).toEqual({ kind: 'none' })
    expect(previewAddRoom(dungeon, ids[1] ?? '', 'W')).toEqual({ kind: 'none' })
    expect(previewAddRoom(dungeon, ids[0] ?? '', 'N')).toEqual({ kind: 'create' })
  })

  it('offers to connect to an unconnected room that is next door', () => {
    const { dungeon, ids } = chain('E', 'S', 'W')

    expect(previewAddRoom(dungeon, ids[3] ?? '', 'N')).toEqual({ kind: 'connect', roomId: ids[0] })
  })

  it('changes nothing', () => {
    const { dungeon, ids } = chain('E')
    const before = JSON.stringify(dungeon)

    previewAddRoom(dungeon, ids[0] ?? '', 'N')

    expect(JSON.stringify(dungeon)).toBe(before)
  })
})

describe('describeRoom', () => {
  it('describes the entrance with its exits', () => {
    const { dungeon, ids } = chain('E')

    const description = describeRoom(dungeon, ids[0] ?? '', new Set())

    expect(description).toMatchObject({
      number: 1,
      title: 'Untitled room',
      flags: '',
      extras: 'Entrance. Exits: east.',
      text: 'Room 1: Untitled room. Entrance. Exits: east.',
    })
  })

  it('says when a room has no exits, is dark, or cannot be reached', () => {
    const { dungeon, ids } = chain('E')
    const secondId = ids[1] ?? ''
    const second = dungeon.rooms[secondId]
    if (second === undefined) throw new Error('missing room')
    const dark: Dungeon = {
      ...dungeon,
      rooms: { ...dungeon.rooms, [secondId]: { ...second, title: 'Well', dark: true } },
    }

    const description = describeRoom(dark, secondId, new Set([secondId]))

    expect(description.number).toBe(2)
    expect(description.flags).toBe('(D)')
    expect(description.text).toBe(
      'Room 2: Well (D). Dark. Not reachable from the entrance. Exits: west.',
    )
  })

  it('says there are no exits for a room with no passageways', () => {
    const { dungeon, ids } = chain()
    expect(describeRoom(dungeon, ids[0] ?? '', new Set()).extras).toBe('Entrance. No exits.')
  })
})
