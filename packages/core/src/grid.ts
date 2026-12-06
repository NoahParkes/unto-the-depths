/**
 * All directions, clockwise from north. The single source of truth for {@link Direction}.
 */
export const DIRECTIONS = ['N', 'E', 'S', 'W'] as const

/**
 * A cardinal direction on the dungeon grid.
 */
export type Direction = (typeof DIRECTIONS)[number]

/**
 * A position (or an offset) on the dungeon grid.
 * Columns increase going east and rows increase going south, matching screen coordinates.
 *
 * @param col The column index, starting at 0 for the leftmost column.
 * @param row The row index, starting at 0 for the topmost row.
 */
export interface Cell {
  readonly col: number
  readonly row: number
}

/**
 * Per-direction data. Typed as a Record so every direction must be covered.
 *
 * @argument delta The offset to apply to a cell to move one step in this direction.
 * @argument opposite The direction facing the opposite way.
 */
const DIRECTION_INFO: Record<Direction, { readonly delta: Cell; readonly opposite: Direction }> = {
  N: { delta: { col: 0, row: -1 }, opposite: 'S' },
  E: { delta: { col: 1, row: 0 }, opposite: 'W' },
  S: { delta: { col: 0, row: 1 }, opposite: 'N' },
  W: { delta: { col: -1, row: 0 }, opposite: 'E' },
}

/**
 * Adds an offset to a cell. Reusable for steps, drags and viewport panning.
 *
 * @param cell The cell to translate.
 * @param offset The offset to apply.
 * @returns The translated cell.
 */
export function translate(cell: Cell, offset: Cell): Cell {
  return { col: cell.col + offset.col, row: cell.row + offset.row }
}

/**
 * Returns the cell one step away in the given direction.
 *
 * @param cell The cell to step from.
 * @param direction The direction to step in.
 * @returns The cell one step away in the given direction.
 */
export function step(cell: Cell, direction: Direction): Cell {
  return translate(cell, DIRECTION_INFO[direction].delta)
}

/**
 * Returns the direction facing the opposite way.
 *
 * @param direction The direction to reverse.
 * @returns The direction facing the opposite way.
 */
export function opposite(direction: Direction): Direction {
  return DIRECTION_INFO[direction].opposite
}

/**
 * Returns whether two cells are the same position.
 *
 * @param a The first cell.
 * @param b The second cell.
 * @returns True if the cells are the same position, false otherwise.
 */
export function cellsEqual(a: Cell, b: Cell): boolean {
  return a.col === b.col && a.row === b.row
}

/**
 * Returns a stable string key for a cell, for use in lookup tables.
 *
 * @param cell The cell for which to generate a key.
 * @returns A string key representing the cell's position.
 */
export function cellKey(cell: Cell): string {
  return `${cell.col},${cell.row}`
}

/**
 * A straight line from one cell to another.
 *
 * @argument direction The direction the line runs in.
 * @argument distance How many steps long the line is, at least 1.
 */
export interface Line {
  readonly direction: Direction
  readonly distance: number
}

/**
 * Describes the straight line from one cell to another, if they lie on a line in one of the listed
 * directions. Neighbouring cells have a line of distance 1, and longer lines may cross other cells.
 *
 * @param from The starting cell.
 * @param to The target cell.
 * @returns The direction and length of the line, or undefined if the cells are the same or not on a line.
 */
export function lineBetween(from: Cell, to: Cell): Line | undefined {
  const offsetCol = to.col - from.col
  const offsetRow = to.row - from.row
  for (const direction of DIRECTIONS) {
    const { delta } = DIRECTION_INFO[direction]
    const distance = delta.col === 0 ? offsetRow / delta.row : offsetCol / delta.col
    if (
      distance >= 1 &&
      Number.isInteger(distance) &&
      offsetCol === distance * delta.col &&
      offsetRow === distance * delta.row
    ) {
      return { direction, distance }
    }
  }
  return undefined
}

/**
 * Returns the direction of the straight line from one cell to another, at any distance.
 *
 * @param from The starting cell.
 * @param to The target cell.
 * @returns The direction, or undefined if the cells are the same or not on a line.
 */
export function directionBetween(from: Cell, to: Cell): Direction | undefined {
  return lineBetween(from, to)?.direction
}

/**
 * Lists the cells strictly between two cells on a straight line, in order from the first.
 *
 * @param from The starting cell.
 * @param to The target cell.
 * @returns The cells between them, which is empty for neighbouring cells and for cells not on a line.
 */
export function cellsBetween(from: Cell, to: Cell): Cell[] {
  const line = lineBetween(from, to)
  const cells: Cell[] = []
  if (line === undefined) return cells
  let current = from
  for (let travelled = 1; travelled < line.distance; travelled++) {
    current = step(current, line.direction)
    cells.push(current)
  }
  return cells
}
