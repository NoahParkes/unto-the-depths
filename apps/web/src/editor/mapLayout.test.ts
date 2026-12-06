import {
  addRoomInDirection,
  createDungeon,
  createSequentialIdGenerator,
  getEntranceId,
  type Direction,
  type Dungeon,
} from '@utd/core'
import { describe, expect, it } from 'vitest'
import { computeMapLayout } from './mapLayout.ts'

/**
 * Builds a dungeon by adding one room after another, each from the room added before it.
 *
 * @param moves The directions to go in, starting from the entrance.
 * @returns The dungeon.
 */
function chain(...moves: Direction[]): Dungeon {
  const context = { newId: createSequentialIdGenerator('x') }
  let dungeon = createDungeon(context)
  let current = getEntranceId(dungeon)
  for (const move of moves) {
    const result = addRoomInDirection(context, dungeon, current, move)
    dungeon = result.dungeon
    current = result.outcome.roomId
  }
  return dungeon
}

describe('computeMapLayout', () => {
  it('draws a lone room in the middle of a padded grid', () => {
    const dungeon = chain()

    const layout = computeMapLayout(dungeon)

    expect(layout.cols).toBe(3)
    expect(layout.rows).toBe(3)
    expect(layout.rooms).toEqual([{ id: getEntranceId(dungeon), col: 1, row: 1 }])
    expect(layout.passages).toEqual([])
  })

  it('sizes the grid to fit the rooms, and draws passageways between the centres of their cells', () => {
    const layout = computeMapLayout(chain('E', 'S'))

    expect(layout.cols).toBe(4)
    expect(layout.rows).toBe(4)
    expect(layout.rooms.map((room) => [room.col, room.row])).toEqual([
      [1, 1],
      [2, 1],
      [2, 2],
    ])
    const sums = layout.passages.map((p) => [p.fromCol + p.toCol, p.fromRow + p.toRow])
    expect(sums).toEqual([
      [4, 3],
      [5, 4],
    ])
  })

  it('shifts rooms that lie at negative cells so nothing is drawn outside the grid', () => {
    const layout = computeMapLayout(chain('W', 'N'))

    expect(layout.cols).toBe(4)
    expect(layout.rows).toBe(4)
    expect(layout.rooms.map((room) => [room.col, room.row])).toEqual([
      [2, 2],
      [1, 2],
      [1, 1],
    ])
  })

  it('lists rooms in room order', () => {
    const dungeon = chain('E', 'E')
    expect(computeMapLayout(dungeon).rooms.map((room) => room.id)).toEqual(dungeon.roomOrder)
  })
})
