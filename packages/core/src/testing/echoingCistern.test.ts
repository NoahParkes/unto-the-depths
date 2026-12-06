import { describe, expect, it } from 'vitest'
import { addRoomInDirection } from '../commands/addRoomInDirection'
import { createDungeon } from '../commands/createDungeon'
import { setRoomNumber } from '../commands/setRoomNumber'
import { cellKey, directionBetween, lineBetween, type Cell, type Direction } from '../grid'
import { buildDungeonViews, formatRoomHeading, isSignEntry } from '../projections/roomView'
import { findRoomAtCell, requireRoom } from '../queries/rooms'
import { targetNumberForTier } from '../ruleset/hostility'
import type { Dungeon } from '../schema/dungeon'
import { createTestContext } from '../testing/context'
import { ECHOING_CISTERN_CONNECTIONS, createEchoingCisternFixture } from '../testing/echoingCistern'
import { deepFreeze } from '../testing/freeze'
import { validateDungeon } from '../validation/validate'

/**
 * The room headings the module prints, in room order.
 */
const EXPECTED_HEADINGS = [
  '1. Slimy Crossroads (D,T)',
  '2. Eastern Passage (D)',
  '3. Highboots Hideout (D)',
  '4. Boiler Room (T)',
  '5. River of Filth (D,E)',
  "6. Tunnel Blesser's Altar (E)",
  '7. Overflowing Bridge (E)',
  '8. Western Passage (D)',
  '9. Crumbling Stairwell (D,E)',
  '10. Splintering Bridge (D,T)',
  '11. Desolate Rocks (D)',
  '12. Echoing Cistern (E)',
]

/**
 * The label of each lettered entry in each room, in room order. A dash is an entry with no label.
 * These match the module except in room 6, where the module's second sign (a pipe to the harbour)
 * leads nowhere, so it is a detail here.
 */
const EXPECTED_LABELS = [
  ['Room Trap', '-', '-', 'Sign', 'Sign', 'Sign'],
  ['Detail Trap', 'Detail Trap', 'Sign', 'Sign'],
  ['-', '-', '-', '-', '-'],
  ['Room Trap', '-', 'Sign', 'Sign'],
  ['Encounter', '-', '-', '-', 'Sign', 'Sign', 'Sign'],
  ['Encounter', '-', '-', '-', '-', 'Sign'],
  ['Encounter', '-', '-', 'Sign', 'Sign'],
  ['-', '-', '-', '-', 'Sign'],
  ['Encounter', 'Detail Trap', '-', 'Sign'],
  ['Room Trap', '-', 'Sign', 'Sign'],
  ['-', 'Sign'],
  ['Encounter', '-', 'Detail Trap', '-', 'Sign'],
]

/**
 * The room numbers the printed signs of each room lead to, in room order, sorted.
 */
const EXPECTED_SIGN_TARGETS = [
  [2, 5, 6],
  [1, 4],
  [],
  [5, 10],
  [1, 8, 11],
  [7],
  [6, 8],
  [9],
  [12],
  [4, 12],
  [5],
  [9],
]

/**
 * Every printed sign as room number, direction and the number of the room it leads to. The
 * directions are derived from the grid and match what the module prints, apart from the two listed
 * in {@link NARRATIVE_SIGNS}.
 */
const PRINTED_SIGNS: readonly (readonly [number, Direction, number])[] = [
  [1, 'W', 6],
  [1, 'N', 5],
  [1, 'E', 2],
  [2, 'N', 4],
  [4, 'W', 5],
  [4, 'N', 10],
  [5, 'W', 8],
  [5, 'S', 1],
  [5, 'N', 11],
  [6, 'N', 7],
  [7, 'N', 8],
  [7, 'S', 6],
  [8, 'N', 9],
  [9, 'E', 12],
  [10, 'N', 12],
  [10, 'S', 4],
  [11, 'S', 5],
]

/**
 * Signs whose printed compass word follows the story and not the map: room 2 calls the bend back
 * toward room 1 "south" and room 12 calls the way to room 9 "northwest", but on the grid both are west.
 */
const NARRATIVE_SIGNS: readonly (readonly [number, Direction, number])[] = [
  [2, 'W', 1],
  [12, 'W', 9],
]

/**
 * The map as described: each entry means the second room is in the given direction from the first.
 */
const RELATIONS: readonly (readonly [number, Direction, number])[] = [
  [1, 'E', 2],
  [2, 'E', 3],
  [2, 'N', 4],
  [4, 'N', 10],
  [4, 'W', 5],
  [5, 'S', 1],
  [5, 'N', 11],
  [10, 'W', 11],
  [1, 'W', 6],
  [6, 'N', 7],
  [7, 'N', 8],
  [5, 'W', 8],
  [8, 'N', 9],
  [12, 'W', 9],
]

/**
 * The commands that build the module's map from a new dungeon, each given as the cell to act from,
 * a direction and a distance. Moves that land on an existing room connect to it instead.
 */
const BUILD_STEPS: readonly (readonly [Cell, Direction, number])[] = [
  [{ col: 0, row: 0 }, 'E', 1],
  [{ col: 1, row: 0 }, 'E', 1],
  [{ col: 1, row: 0 }, 'N', 2],
  [{ col: 1, row: -2 }, 'N', 1],
  [{ col: 1, row: -2 }, 'W', 1],
  [{ col: 0, row: 0 }, 'N', 2],
  [{ col: 0, row: -2 }, 'N', 1],
  [{ col: 0, row: -2 }, 'W', 1],
  [{ col: 0, row: 0 }, 'W', 1],
  [{ col: -1, row: 0 }, 'N', 1],
  [{ col: -1, row: -1 }, 'N', 1],
  [{ col: -1, row: -2 }, 'N', 2],
  [{ col: -1, row: -4 }, 'E', 2],
  [{ col: 1, row: -3 }, 'N', 1],
]

/**
 * Creates a frozen copy of the fixture, so any attempt to modify it throws.
 *
 * @returns The dungeon.
 */
function createStart(): Dungeon {
  return deepFreeze(createEchoingCisternFixture())
}

/**
 * Sorts numbers in ascending order without modifying the input.
 *
 * @param numbers The numbers to sort.
 * @returns A new sorted list.
 */
function sorted(numbers: readonly number[]): number[] {
  return [...numbers].sort((a, b) => a - b)
}

/**
 * Finds the cell of a room by its number in the module.
 *
 * @param dungeon The dungeon to read.
 * @param number The room's number.
 * @returns The room's cell.
 */
function cellOf(dungeon: Dungeon, number: number): Cell {
  return requireRoom(dungeon, `r${number}`).cell
}

/**
 * Summarises a dungeon's layout without its IDs: the cells that hold rooms and the connections between
 * them, so two dungeons built differently can be compared.
 *
 * @param dungeon The dungeon to describe.
 * @returns The sorted cell keys, and the sorted connections as pairs of cell keys.
 */
function describeLayout(dungeon: Dungeon): { cells: string[]; connections: string[] } {
  const cells = Object.values(dungeon.rooms).map((room) => cellKey(room.cell))
  const connections = Object.values(dungeon.passageways).map((passage) =>
    passage.ends
      .map((end) => cellKey(requireRoom(dungeon, end.roomId).cell))
      .sort()
      .join('|'),
  )
  return { cells: cells.sort(), connections: connections.sort() }
}

/**
 * Applies one build step: finds the room at a cell and adds a room or connection from it.
 *
 * @param context The command context.
 * @param dungeon The dungeon to change.
 * @param from The cell of the room to act from.
 * @param direction The direction to go in.
 * @param distance How many cells away the target is.
 * @returns The updated dungeon.
 */
function applyBuildStep(
  context: ReturnType<typeof createTestContext>,
  dungeon: Dungeon,
  from: Cell,
  direction: Direction,
  distance: number,
): Dungeon {
  const room = findRoomAtCell(dungeon, from)
  if (room === undefined) throw new Error(`No room at ${cellKey(from)} to build from`)
  return addRoomInDirection(context, dungeon, room.id, direction, distance).dungeon
}

/**
 * Builds the module's map using only commands, starting from a new dungeon.
 *
 * @returns The dungeon.
 */
function buildWithCommands(): Dungeon {
  const context = createTestContext()
  return BUILD_STEPS.reduce(
    (dungeon, [from, direction, distance]) =>
      applyBuildStep(context, dungeon, from, direction, distance),
    createDungeon(context, { title: 'Echoing Cistern', hostilityTier: 0 }),
  )
}

describe('the Echoing Cistern fixture', () => {
  it('is a valid dungeon with no warnings, and survives a round trip through JSON', () => {
    const dungeon = createStart()
    expect(validateDungeon(dungeon)).toEqual({ ok: true, dungeon, warnings: [] })

    const copy: unknown = JSON.parse(JSON.stringify(dungeon))
    expect(validateDungeon(copy)).toEqual({ ok: true, dungeon, warnings: [] })
  })

  it('has twelve rooms, a First Day tier with a target number of 10, and the listed connections', () => {
    const dungeon = createStart()
    expect(dungeon.roomOrder).toEqual(Array.from({ length: 12 }, (_, index) => `r${index + 1}`))
    expect(dungeon.hostilityTier).toBe(0)
    expect(targetNumberForTier(dungeon.hostilityTier)).toBe(10)
    expect(dungeon.overview.specialRules).toHaveLength(3)

    const drawn = Object.values(dungeon.passageways).map((passage) =>
      passage.ends
        .map((end) => Number(end.roomId.slice(1)))
        .sort((a, b) => a - b)
        .join('-'),
    )
    const listed = ECHOING_CISTERN_CONNECTIONS.map(([a, b]) =>
      [a, b].sort((x, y) => x - y).join('-'),
    )
    expect(drawn.sort()).toEqual(listed.sort())
    expect(drawn).toHaveLength(14)
  })

  it('places every room where the map says, with room 1 on the bottom row', () => {
    const dungeon = createStart()
    const actual = RELATIONS.map(([from, , to]) =>
      directionBetween(cellOf(dungeon, from), cellOf(dungeon, to)),
    )
    expect(actual).toEqual(RELATIONS.map(([, direction]) => direction))

    const rows = Object.values(dungeon.rooms).map((room) => room.cell.row)
    expect(Math.max(...rows)).toBe(cellOf(dungeon, 1).row)
  })

  it('uses long passageways only where the map leaves a gap between rooms', () => {
    const dungeon = createStart()
    const long = Object.values(dungeon.passageways)
      .filter((passage) => {
        const [first, second] = passage.ends.map((end) => requireRoom(dungeon, end.roomId).cell)
        return (
          first !== undefined &&
          second !== undefined &&
          (lineBetween(first, second)?.distance ?? 0) > 1
        )
      })
      .map((passage) => passage.id)
    expect(long.sort()).toEqual(['p1-5', 'p2-4', 'p8-9', 'p9-12'])
  })

  it('prints the headings the module prints, flags included', () => {
    const views = buildDungeonViews(createStart(), { hideBlankSigns: true })
    expect(views.map(formatRoomHeading)).toEqual(EXPECTED_HEADINGS)
  })

  it("lists features in the module's order with its labels, then the signs it prints", () => {
    const views = buildDungeonViews(createStart(), { hideBlankSigns: true })
    expect(views.map((view) => view.entries.map((entry) => entry.label ?? '-'))).toEqual(
      EXPECTED_LABELS,
    )
    for (const view of views) {
      expect(view.entries.map((entry) => entry.letter)).toEqual(
        'ABCDEFGH'.split('').slice(0, view.entries.length),
      )
    }
  })

  it('shows signs that lead to the rooms the module points to', () => {
    const views = buildDungeonViews(createStart(), { hideBlankSigns: true })
    expect(
      views.map((view) => sorted(view.entries.filter(isSignEntry).map((entry) => entry.leadsTo))),
    ).toEqual(EXPECTED_SIGN_TARGETS)
  })

  it('derives sign directions from the map, matching the module apart from two narrative ones', () => {
    const views = buildDungeonViews(createStart(), { hideBlankSigns: true })
    const actual = views.flatMap((view) =>
      view.entries
        .filter(isSignEntry)
        .map((entry) => `${view.number}${entry.direction}${entry.leadsTo}`),
    )
    const expected = [...PRINTED_SIGNS, ...NARRATIVE_SIGNS].map(
      ([room, direction, leadsTo]) => `${room}${direction}${leadsTo}`,
    )
    expect(actual.sort()).toEqual(expected.sort())
  })

  it('shows every connection when blank signs are kept', () => {
    for (const view of buildDungeonViews(createStart())) {
      const expected = ECHOING_CISTERN_CONNECTIONS.filter(
        ([a, b]) => a === view.number || b === view.number,
      ).map(([a, b]) => (a === view.number ? b : a))
      const actual = view.entries.filter(isSignEntry).map((entry) => entry.leadsTo)
      expect(sorted(actual)).toEqual(sorted(expected))
    }
  })

  it('can be built from a new dungeon using only commands', () => {
    const built = buildWithCommands()
    expect(validateDungeon(built).ok).toBe(true)
    expect(describeLayout(built)).toEqual(describeLayout(createStart()))
  })

  it('does not let a passageway skip a room: room 6 cannot connect straight to room 8', () => {
    const start = createStart()
    const result = addRoomInDirection(createTestContext(), start, 'r6', 'N', 2)
    expect(result.dungeon).toBe(start)
    expect(result.outcome).toEqual({
      kind: 'blocked',
      roomId: 'r6',
      blockedBy: { type: 'room', id: 'r7' },
    })
  })

  it('follows renumbering through to the entrance, the headings and the signs that lead to a room', () => {
    const { dungeon } = setRoomNumber(createStart(), 'r12', 1)
    const views = buildDungeonViews(dungeon, { hideBlankSigns: true })

    expect(views[0]).toMatchObject({ roomId: 'r12', number: 1, isEntrance: true })
    expect(views.at(-1)).toMatchObject({ roomId: 'r1', number: 12 })
    expect(views.map(formatRoomHeading).at(-1)).toBe('12. Slimy Crossroads (D,T)')
    expect(views.find((view) => view.roomId === 'r9')?.entries.filter(isSignEntry)).toMatchObject([
      { leadsToRoomId: 'r12', leadsTo: 1 },
    ])
    expect(validateDungeon(dungeon).ok).toBe(true)
  })
})
