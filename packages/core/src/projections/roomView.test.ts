import { describe, expect, it } from 'vitest'
import { addFeature } from '../commands/features'
import { addRoomInDirection } from '../commands/addRoomInDirection'
import { createDungeon } from '../commands/createDungeon'
import { setRoomNumber } from '../commands/setRoomNumber'
import { updateSign } from '../commands/updateSign'
import { createBlankFeature } from '../factories'
import { getEntranceId } from '../queries/rooms'
import type { Dungeon } from '../schema/dungeon'
import type { Feature } from '../schema/feature'
import { createTestContext } from '../testing/context'
import { createRoomFixture, createRowDungeonFixture } from '../testing/fixtures'
import { deepFreeze } from '../testing/freeze'
import {
  buildDungeonViews,
  buildRoomView,
  formatRoomHeading,
  isFeatureEntry,
  isSignEntry,
  type RoomEntry,
} from './roomView'

/**
 * Creates a frozen dungeon of three rooms in a row whose middle room, `r2`, is lit, titled
 * `Boiler Room`, and holds the given features. Freezing means any attempt to modify it throws.
 *
 * @param features The features of the middle room, in stored order.
 * @returns The dungeon.
 */
function createStart(features: Feature[]): Dungeon {
  const dungeon = createRowDungeonFixture(3)
  dungeon.rooms['r2'] = createRoomFixture(
    'r2',
    { col: 1, row: 0 },
    { title: 'Boiler Room', description: 'A boiler.', dark: false, features },
  )
  return deepFreeze(dungeon)
}

/**
 * Summarises entries as their letter, label and identifier, for concise assertions.
 *
 * @param entries The entries to summarise.
 * @returns One triple per entry: the letter, the label (or `-` when there is none) and the feature or passageway ID.
 */
function summarise(entries: readonly RoomEntry[]): string[][] {
  return entries.map((entry) => [
    entry.letter,
    entry.label ?? '-',
    isFeatureEntry(entry) ? entry.feature.id : entry.passageId,
  ])
}

describe('buildRoomView', () => {
  it('carries the room number, entrance status, text and flags', () => {
    const start = createStart([createBlankFeature('t1', 'roomTrap')])
    expect(buildRoomView(start, 'r2')).toMatchObject({
      roomId: 'r2',
      number: 2,
      isEntrance: false,
      title: 'Boiler Room',
      description: 'A boiler.',
      flags: { dark: false, trap: true, encounter: false },
    })
    expect(buildRoomView(start, 'r1')).toMatchObject({ number: 1, isEntrance: true })
  })

  it('orders features by the rules, letters them and puts signs after them', () => {
    const trappedDetail: Feature = {
      id: 'd2',
      kind: 'detail',
      title: '',
      text: '',
      parts: [],
      trapped: true,
    }
    const start = createStart([
      createBlankFeature('d1', 'detail'),
      trappedDetail,
      createBlankFeature('t1', 'roomTrap'),
      createBlankFeature('e1', 'encounter'),
      createBlankFeature('d3', 'detail'),
    ])

    expect(summarise(buildRoomView(start, 'r2').entries)).toEqual([
      ['A', 'Encounter', 'e1'],
      ['B', 'Room Trap', 't1'],
      ['C', '-', 'd1'],
      ['D', 'Detail Trap', 'd2'],
      ['E', '-', 'd3'],
      ['F', 'Sign', 'p2'],
      ['G', 'Sign', 'p1'],
    ])
  })

  it('lists one sign per passageway clockwise from north, with the number of the room it leads to', () => {
    const context = createTestContext()
    let dungeon = createDungeon(context)
    const entranceId = getEntranceId(dungeon)
    for (const direction of ['W', 'N', 'S', 'E'] as const) {
      dungeon = addRoomInDirection(context, dungeon, entranceId, direction).dungeon
    }

    const signs = buildRoomView(dungeon, entranceId).entries.filter(isSignEntry)
    expect(
      signs.map((sign) => [sign.letter, sign.direction, sign.directionName, sign.leadsTo]),
    ).toEqual([
      ['A', 'N', 'North', 3],
      ['B', 'E', 'East', 5],
      ['C', 'S', 'South', 4],
      ['D', 'W', 'West', 2],
    ])

    dungeon = addFeature(context, dungeon, entranceId, 'detail').dungeon
    const lettered = buildRoomView(dungeon, entranceId).entries.map((entry) => entry.letter)
    expect(lettered).toEqual(['A', 'B', 'C', 'D', 'E'])
  })

  it('shows each room the sign stored at its own end of the passageway', () => {
    const start = deepFreeze(createRowDungeonFixture(2))
    const edited = updateSign(
      updateSign(start, 'p1', 'r1', { text: 'From the first room.' }),
      'p1',
      'r2',
      { text: 'From the second room.' },
    )

    expect(buildRoomView(edited, 'r1').entries[0]).toMatchObject({
      type: 'sign',
      direction: 'E',
      leadsTo: 2,
      leadsToRoomId: 'r2',
      sign: { text: 'From the first room.' },
    })
    expect(buildRoomView(edited, 'r2').entries[0]).toMatchObject({
      type: 'sign',
      direction: 'W',
      leadsTo: 1,
      leadsToRoomId: 'r1',
      sign: { text: 'From the second room.' },
    })
  })

  it('throws for a room that does not exist', () => {
    const start = deepFreeze(createRowDungeonFixture(2))
    expect(() => buildRoomView(start, 'ghost')).toThrow(RangeError)
    expect(() => buildRoomView(start, 'constructor')).toThrow(RangeError)
  })

  it('throws when a passageway joins rooms that are not on neighbouring cells', () => {
    const dungeon = createRowDungeonFixture(2)
    dungeon.rooms['r2'] = createRoomFixture('r2', { col: 5, row: 5 })
    expect(() => buildRoomView(deepFreeze(dungeon), 'r1')).toThrow(RangeError)
  })
})

describe('buildRoomView with hideBlankSigns', () => {
  it('keeps every connection by default, and leaves blank signs out of the letters when asked', () => {
    const start = deepFreeze(createRowDungeonFixture(2))
    const withText = updateSign(start, 'p1', 'r1', { text: 'A clue.' })

    expect(buildRoomView(withText, 'r2').entries.map((entry) => entry.letter)).toEqual(['A'])
    expect(buildRoomView(withText, 'r2', { hideBlankSigns: true }).entries).toEqual([])
    expect(buildRoomView(withText, 'r1', { hideBlankSigns: true }).entries).toHaveLength(1)
  })

  it('counts a sign with hints but no text as written, and keeps letters consecutive', () => {
    const start = deepFreeze(createRowDungeonFixture(3))
    const hinted = updateSign(start, 'p2', 'r2', { hints: ['encounter'] })

    const entries = buildRoomView(hinted, 'r2', { hideBlankSigns: true }).entries
    expect(entries).toHaveLength(1)
    expect(entries[0]).toMatchObject({ letter: 'A', type: 'sign', leadsTo: 3 })
  })
})

describe('buildDungeonViews', () => {
  it('returns a view for every room in number order, following renumbering', () => {
    const start = deepFreeze(createRowDungeonFixture(3))
    expect(buildDungeonViews(start).map((view) => view.roomId)).toEqual(['r1', 'r2', 'r3'])

    const { dungeon } = setRoomNumber(start, 'r3', 1)
    expect(
      buildDungeonViews(dungeon).map((view) => [view.number, view.roomId, view.isEntrance]),
    ).toEqual([
      [1, 'r3', true],
      [2, 'r2', false],
      [3, 'r1', false],
    ])
  })
})

describe('entry type guards', () => {
  it('tell features from signs', () => {
    const entries = buildRoomView(createStart([createBlankFeature('d1', 'detail')]), 'r2').entries
    expect(entries.filter(isFeatureEntry)).toHaveLength(1)
    expect(entries.filter(isSignEntry)).toHaveLength(2)
  })
})

describe('formatRoomHeading', () => {
  it('prints the number, title and flags the way adventures do, leaving out empty parts', () => {
    const none = { dark: false, trap: false, encounter: false }
    expect(
      formatRoomHeading({
        number: 1,
        title: 'Slimy Crossroads',
        flags: { dark: true, trap: true, encounter: false },
      }),
    ).toBe('1. Slimy Crossroads (D,T)')
    expect(
      formatRoomHeading({
        number: 12,
        title: 'Echoing Cistern',
        flags: { dark: false, trap: false, encounter: true },
      }),
    ).toBe('12. Echoing Cistern (E)')
    expect(formatRoomHeading({ number: 3, title: '', flags: { ...none, dark: true } })).toBe(
      '3. (D)',
    )
    expect(formatRoomHeading({ number: 4, title: 'Plain', flags: none })).toBe('4. Plain')
  })
})
