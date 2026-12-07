import {
  addFeature,
  createDungeon,
  createSequentialIdGenerator,
  getEntranceId,
  moveFeature,
  requireRoom,
  type Dungeon,
  type FeatureKind,
} from '@utd/core'
import { describe, expect, it } from 'vitest'
import { featureMoveTarget, partMoveTarget } from './featureMoves.ts'

/**
 * Builds a dungeon whose entrance has features of the given kinds, in that stored order.
 *
 * @param kinds The kinds of feature to add, in order.
 * @returns The dungeon, the entrance's ID and the features' IDs in stored order.
 */
function withFeatures(kinds: FeatureKind[]): { dungeon: Dungeon; roomId: string; ids: string[] } {
  const context = { newId: createSequentialIdGenerator('x') }
  let dungeon = createDungeon(context)
  const roomId = getEntranceId(dungeon)
  const ids: string[] = []
  for (const kind of kinds) {
    const result = addFeature(context, dungeon, roomId, kind)
    dungeon = result.dungeon
    ids.push(result.featureId)
  }
  return { dungeon, roomId, ids }
}

describe('featureMoveTarget', () => {
  it('finds the neighbour of the same kind, stepping over features of other kinds', () => {
    const { dungeon, roomId, ids } = withFeatures(['detail', 'encounter', 'detail'])
    const features = requireRoom(dungeon, roomId).features

    expect(featureMoveTarget(features, ids[2] ?? '', -1)).toBe(0)
    expect(featureMoveTarget(features, ids[0] ?? '', 1)).toBe(2)
  })

  it('gives nothing at the ends, for a feature alone of its kind, or for an unknown feature', () => {
    const { dungeon, roomId, ids } = withFeatures(['detail', 'encounter', 'detail'])
    const features = requireRoom(dungeon, roomId).features

    expect(featureMoveTarget(features, ids[0] ?? '', -1)).toBeUndefined()
    expect(featureMoveTarget(features, ids[2] ?? '', 1)).toBeUndefined()
    expect(featureMoveTarget(features, ids[1] ?? '', -1)).toBeUndefined()
    expect(featureMoveTarget(features, ids[1] ?? '', 1)).toBeUndefined()
    expect(featureMoveTarget(features, 'missing', 1)).toBeUndefined()
  })

  it('gives a position that really swaps the two features when passed to moveFeature', () => {
    const { dungeon, roomId, ids } = withFeatures(['detail', 'encounter', 'detail'])
    const features = requireRoom(dungeon, roomId).features

    const up = featureMoveTarget(features, ids[2] ?? '', -1) ?? -1
    const movedUp = moveFeature(dungeon, roomId, ids[2] ?? '', up)
    const down = featureMoveTarget(features, ids[0] ?? '', 1) ?? -1
    const movedDown = moveFeature(dungeon, roomId, ids[0] ?? '', down)

    const detailsAfterUp = requireRoom(movedUp, roomId)
      .features.filter((f) => f.kind === 'detail')
      .map((f) => f.id)
    const detailsAfterDown = requireRoom(movedDown, roomId)
      .features.filter((f) => f.kind === 'detail')
      .map((f) => f.id)
    expect(detailsAfterUp).toEqual([ids[2], ids[0]])
    expect(detailsAfterDown).toEqual([ids[2], ids[0]])
  })
})

describe('partMoveTarget', () => {
  it('moves one place, and gives nothing past either end', () => {
    expect(partMoveTarget(3, 1, -1)).toBe(0)
    expect(partMoveTarget(3, 1, 1)).toBe(2)
    expect(partMoveTarget(3, 0, -1)).toBeUndefined()
    expect(partMoveTarget(3, 2, 1)).toBeUndefined()
    expect(partMoveTarget(0, 0, 1)).toBeUndefined()
  })
})
