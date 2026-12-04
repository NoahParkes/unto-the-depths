import { describe, expect, it } from 'vitest'
import { setRoomNumber } from '../commands/setRoomNumber'
import { buildDungeonViews, formatRoomHeading, isSignEntry } from '../projections/roomView'
import { targetNumberForTier } from '../ruleset/hostility'
import {
  ECHOING_CISTERN_CONNECTIONS,
  ECHOING_CISTERN_OMITTED,
  createEchoingCisternFixture,
  getEchoingCisternDrawnConnections,
} from '../testing/echoingCistern'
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
 * Rooms 4 and 7 each print one more sign in the module, for the connection that is left out.
 */
const EXPECTED_LABELS = [
  ['Room Trap', '-', '-', 'Sign', 'Sign', 'Sign'],
  ['Detail Trap', 'Detail Trap', 'Sign', 'Sign'],
  ['-', '-', '-', '-', '-'],
  ['Room Trap', '-', 'Sign'],
  ['Encounter', '-', '-', '-', 'Sign', 'Sign', 'Sign'],
  ['Encounter', '-', '-', '-', 'Sign', 'Sign'],
  ['Encounter', '-', '-', 'Sign'],
  ['-', '-', '-', '-', 'Sign'],
  ['Encounter', 'Detail Trap', '-', 'Sign'],
  ['Room Trap', '-', 'Sign', 'Sign'],
  ['-', 'Sign'],
  ['Encounter', '-', 'Detail Trap', '-', 'Sign'],
]

/**
 * The room numbers the printed signs of each room lead to, in room order, sorted. The module's
 * order and compass words are not compared, because the grid derives its own.
 */
const EXPECTED_SIGN_TARGETS = [
  [2, 5, 6],
  [1, 4],
  [],
  [10],
  [1, 8, 11],
  [1, 7],
  [6],
  [9],
  [12],
  [4, 12],
  [5],
  [9],
]

/**
 * Creates a frozen copy of the fixture, so any attempt to modify it throws.
 *
 * @returns The dungeon.
 */
function createStart() {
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
 * Tests whether connections can be coloured with two colours so that every connection joins
 * different colours. A grid of rooms can only be drawn this way, because moving one cell always
 * changes the parity of column plus row.
 *
 * @param edges The connections, as pairs of room numbers.
 * @returns True if the connections have no loop of odd length.
 */
function isBipartite(edges: readonly (readonly [number, number])[]): boolean {
  const neighbours = new Map<number, number[]>()
  for (const [a, b] of edges) {
    neighbours.set(a, [...(neighbours.get(a) ?? []), b])
    neighbours.set(b, [...(neighbours.get(b) ?? []), a])
  }

  const colours = new Map<number, number>()
  for (const start of neighbours.keys()) {
    if (colours.has(start)) continue
    colours.set(start, 0)
    const queue = [start]
    // An array iterator also visits items appended during the loop, which makes this a breadth-first search.
    for (const current of queue) {
      const currentColour = colours.get(current) ?? 0
      for (const next of neighbours.get(current) ?? []) {
        const nextColour = colours.get(next)
        if (nextColour === undefined) {
          colours.set(next, 1 - currentColour)
          queue.push(next)
        } else if (nextColour === currentColour) {
          return false
        }
      }
    }
  }
  return true
}

describe('the Echoing Cistern fixture', () => {
  it('is a valid dungeon with no warnings, and survives a round trip through JSON', () => {
    const dungeon = createStart()
    expect(validateDungeon(dungeon)).toEqual({ ok: true, dungeon, warnings: [] })

    const copy: unknown = JSON.parse(JSON.stringify(dungeon))
    expect(validateDungeon(copy)).toEqual({ ok: true, dungeon, warnings: [] })
  })

  it('has twelve rooms numbered as in the module, a First Day tier and a target number of 10', () => {
    const dungeon = createStart()
    expect(dungeon.roomOrder).toEqual(Array.from({ length: 12 }, (_, index) => `r${index + 1}`))
    expect(dungeon.hostilityTier).toBe(0)
    expect(targetNumberForTier(dungeon.hostilityTier)).toBe(10)
    expect(Object.keys(dungeon.passageways)).toHaveLength(12)
    expect(dungeon.overview.specialRules).toHaveLength(3)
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

  it('shows every drawn connection when blank signs are kept, and no others', () => {
    const drawn = getEchoingCisternDrawnConnections()
    for (const view of buildDungeonViews(createStart())) {
      const expected = drawn
        .filter(([a, b]) => a === view.number || b === view.number)
        .map(([a, b]) => (a === view.number ? b : a))
      const actual = view.entries.filter(isSignEntry).map((entry) => entry.leadsTo)
      expect(sorted(actual)).toEqual(sorted(expected))
    }
  })

  it('leaves out only the connection that cannot be drawn, because the full map has a loop of odd length', () => {
    expect(isBipartite(ECHOING_CISTERN_CONNECTIONS)).toBe(false)
    expect(isBipartite(getEchoingCisternDrawnConnections())).toBe(true)
    expect(ECHOING_CISTERN_OMITTED).toEqual([[4, 7]])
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
