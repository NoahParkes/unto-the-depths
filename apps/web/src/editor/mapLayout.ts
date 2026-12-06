import { getOwn, type Dungeon, type Id } from '@utd/core'

/**
 * How many empty cells are left around the rooms, which is where the add buttons of the outer
 * rooms are drawn.
 */
export const MAP_PADDING = 1

/**
 * Where a room is drawn.
 *
 * @argument id The room's ID.
 * @argument col The cell column, counting from the left edge of the drawing.
 * @argument row The cell row, counting from the top edge of the drawing.
 */
export interface MapRoom {
  readonly id: Id
  readonly col: number
  readonly row: number
}

/**
 * Where a passageway is drawn, as the centres of the cells at its two ends, in cell units.
 *
 * @argument id The passageway's ID.
 * @argument fromCol The column of the first end's centre.
 * @argument fromRow The row of the first end's centre.
 * @argument toCol The column of the second end's centre.
 * @argument toRow The row of the second end's centre.
 */
export interface MapPassage {
  readonly id: Id
  readonly fromCol: number
  readonly fromRow: number
  readonly toCol: number
  readonly toRow: number
}

/**
 * How to draw a dungeon's map.
 *
 * @argument cols The width of the drawing in cells, including the padding.
 * @argument rows The height of the drawing in cells, including the padding.
 * @argument rooms Every room, in room order.
 * @argument passages Every passageway whose rooms exist.
 */
export interface MapLayout {
  readonly cols: number
  readonly rows: number
  readonly rooms: readonly MapRoom[]
  readonly passages: readonly MapPassage[]
}

/**
 * Works out where everything goes on the map. Grid cells can be negative, so everything is shifted
 * to start at the padding, and the drawing is sized to fit.
 *
 * @param dungeon The dungeon to draw.
 * @returns The layout.
 */
export function computeMapLayout(dungeon: Dungeon): MapLayout {
  const rooms = dungeon.roomOrder.flatMap((id) => {
    const room = getOwn(dungeon.rooms, id)
    return room === undefined ? [] : [room]
  })

  const cols = rooms.map((room) => room.cell.col)
  const rowsOfRooms = rooms.map((room) => room.cell.row)
  const minCol = Math.min(0, ...cols)
  const minRow = Math.min(0, ...rowsOfRooms)
  const maxCol = Math.max(0, ...cols)
  const maxRow = Math.max(0, ...rowsOfRooms)
  const shiftCol = MAP_PADDING - minCol
  const shiftRow = MAP_PADDING - minRow

  const placed = new Map<Id, MapRoom>(
    rooms.map((room): [Id, MapRoom] => [
      room.id,
      { id: room.id, col: room.cell.col + shiftCol, row: room.cell.row + shiftRow },
    ]),
  )

  const passages = Object.values(dungeon.passageways).flatMap((passage) => {
    const first = placed.get(passage.ends[0].roomId)
    const second = placed.get(passage.ends[1].roomId)
    if (first === undefined || second === undefined) return []
    return [
      {
        id: passage.id,
        fromCol: first.col + 0.5,
        fromRow: first.row + 0.5,
        toCol: second.col + 0.5,
        toRow: second.row + 0.5,
      },
    ]
  })

  return {
    cols: maxCol - minCol + 1 + 2 * MAP_PADDING,
    rows: maxRow - minRow + 1 + 2 * MAP_PADDING,
    rooms: [...placed.values()],
    passages,
  }
}
