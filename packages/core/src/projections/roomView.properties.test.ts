import * as fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { addFeature } from '../commands/features'
import type { CommandContext } from '../commands/context'
import { opposite } from '../grid'
import { createSequentialIdGenerator } from '../ids'
import { FEATURE_DISPLAY_RANK } from '../ruleset/featureOrder'
import type { Dungeon } from '../schema/dungeon'
import { FEATURE_KINDS, type FeatureKind } from '../schema/feature'
import { deepFreeze } from '../testing/freeze'
import { PROPERTY_OPTIONS, buildDungeon, movesArbitrary } from '../testing/moves'
import { toAlphabeticLabel } from '../util/text'
import { buildDungeonViews, isFeatureEntry, isSignEntry } from './roomView'

/**
 * One random instruction to add a feature.
 *
 * @argument pick A number turned into a room by taking it modulo the room count.
 * @argument kind The kind of feature to add.
 */
interface FeatureOp {
  readonly pick: number
  readonly kind: FeatureKind
}

/**
 * Generates random sequences of up to 20 feature additions.
 */
const featureOpsArbitrary = fc.array(
  fc.record({ pick: fc.nat(), kind: fc.constantFrom(...FEATURE_KINDS) }),
  { maxLength: 20 },
)

/**
 * Adds features of random kinds to random rooms. IDs use their own prefix so they cannot collide
 * with the IDs of the dungeon being built on.
 *
 * @param start The dungeon to add to.
 * @param ops The additions to make, in order.
 * @returns The dungeon with the features, frozen.
 */
function addFeatures(start: Dungeon, ops: readonly FeatureOp[]): Dungeon {
  const context: CommandContext = { newId: createSequentialIdGenerator('feature') }
  let dungeon = start
  for (const { pick, kind } of ops) {
    const roomId = dungeon.roomOrder[pick % dungeon.roomOrder.length]
    if (roomId === undefined) throw new Error('A dungeon must always have at least one room')
    dungeon = addFeature(context, dungeon, roomId, kind).dungeon
  }
  return deepFreeze(dungeon)
}

describe('buildRoomView properties', () => {
  it('shows one sign per passageway end, and each sign is matched by one in the room it leads to', () => {
    fc.assert(
      fc.property(movesArbitrary, (moves) => {
        const dungeon = buildDungeon(moves)
        const views = buildDungeonViews(dungeon)
        let signCount = 0

        for (const view of views) {
          for (const entry of view.entries.filter(isSignEntry)) {
            signCount += 1
            const other = views.find((candidate) => candidate.roomId === entry.leadsToRoomId)
            const back = other?.entries
              .filter(isSignEntry)
              .find((candidate) => candidate.leadsToRoomId === view.roomId)
            expect(back).toMatchObject({
              direction: opposite(entry.direction),
              leadsTo: view.number,
            })
            expect(other?.number).toBe(entry.leadsTo)
          }
        }

        expect(signCount).toBe(Object.keys(dungeon.passageways).length * 2)
      }),
      PROPERTY_OPTIONS,
    )
  })

  it('letters entries consecutively, puts features before signs and orders features by the rules', () => {
    fc.assert(
      fc.property(movesArbitrary, featureOpsArbitrary, (moves, ops) => {
        const dungeon = addFeatures(buildDungeon(moves), ops)

        for (const view of buildDungeonViews(dungeon)) {
          view.entries.forEach((entry, index) => {
            expect(entry.letter).toBe(toAlphabeticLabel(index))
          })

          const features = view.entries.filter(isFeatureEntry)
          const stored = dungeon.rooms[view.roomId]?.features ?? []
          expect(view.entries.slice(0, features.length)).toEqual(features)
          expect(features).toHaveLength(stored.length)

          const ranks = features.map((entry) => FEATURE_DISPLAY_RANK[entry.feature.kind])
          expect(ranks).toEqual([...ranks].sort((a, b) => a - b))

          for (const kind of FEATURE_KINDS) {
            const shownIds = features
              .filter((entry) => entry.feature.kind === kind)
              .map((entry) => entry.feature.id)
            const storedIds = stored
              .filter((feature) => feature.kind === kind)
              .map((feature) => feature.id)
            expect(shownIds).toEqual(storedIds)
          }
        }
      }),
      PROPERTY_OPTIONS,
    )
  })
})
