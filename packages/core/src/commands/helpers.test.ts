import { describe, expect, it } from 'vitest'
import {
  createBlankFeature,
  createBlankPart,
  createBlankPassageway,
  createBlankRoom,
} from '../factories'
import {
  createDungeonFixture,
  createFeatureDungeonFixture,
  createLooseRoomDungeonFixture,
  createRowDungeonFixture,
} from '../testing/fixtures'
import { deepFreeze } from '../testing/freeze'
import {
  withFeatureParts,
  withoutPassageway,
  withoutRoom,
  withPassageway,
  withRoom,
  withRoomFeatures,
  withRoomOrder,
  withSpecialRules,
  withUpdatedPassageway,
  withUpdatedRoom,
} from './helpers'

describe('withRoom', () => {
  it('adds the room to the table and the end of the room order, sharing everything else', () => {
    const dungeon = deepFreeze(createDungeonFixture())
    const room = createBlankRoom('r3', { col: 1, row: 0 })

    const result = withRoom(dungeon, room)

    expect(result.rooms['r3']).toBe(room)
    expect(result.roomOrder).toEqual(['r1', 'r2', 'r3'])
    expect(result.passageways).toBe(dungeon.passageways)
  })
})

describe('withPassageway', () => {
  it('adds the passageway to the table, sharing everything else', () => {
    const dungeon = deepFreeze(createDungeonFixture())
    const passage = createBlankPassageway('p2', 'r1', 'r2')

    const result = withPassageway(dungeon, passage)

    expect(result.passageways['p2']).toBe(passage)
    expect(result.rooms).toBe(dungeon.rooms)
    expect(result.roomOrder).toBe(dungeon.roomOrder)
  })
})

describe('withRoomOrder', () => {
  it('replaces the room order, sharing everything else', () => {
    const dungeon = deepFreeze(createDungeonFixture())

    const result = withRoomOrder(dungeon, ['r2', 'r1'])

    expect(result.roomOrder).toEqual(['r2', 'r1'])
    expect(result.rooms).toBe(dungeon.rooms)
    expect(result.passageways).toBe(dungeon.passageways)
  })
})

describe('withoutRoom', () => {
  it('removes the room and its passageways and closes the gap in the numbering, sharing the rest', () => {
    const dungeon = deepFreeze(createRowDungeonFixture(4))

    const result = withoutRoom(dungeon, 'r2')

    expect(result.roomOrder).toEqual(['r1', 'r3', 'r4'])
    expect(Object.keys(result.rooms)).toEqual(['r1', 'r3', 'r4'])
    expect(Object.keys(result.passageways)).toEqual(['p3'])
    expect(result.rooms['r1']).toBe(dungeon.rooms['r1'])
    expect(result.passageways['p3']).toBe(dungeon.passageways['p3'])
  })

  it('shares the whole passageways table when the room has none', () => {
    const dungeon = deepFreeze(createLooseRoomDungeonFixture())
    expect(withoutRoom(dungeon, 'r3').passageways).toBe(dungeon.passageways)
  })
})

describe('withoutPassageway', () => {
  it('removes only that passageway, sharing the rooms and the room order', () => {
    const dungeon = deepFreeze(createRowDungeonFixture(3))

    const result = withoutPassageway(dungeon, 'p1')

    expect(Object.keys(result.passageways)).toEqual(['p2'])
    expect(result.rooms).toBe(dungeon.rooms)
    expect(result.roomOrder).toBe(dungeon.roomOrder)
  })
})

describe('withUpdatedRoom', () => {
  it('replaces one room with the result of the update, sharing everything else', () => {
    const dungeon = deepFreeze(createRowDungeonFixture(3))

    const result = withUpdatedRoom(dungeon, 'r2', (room) => ({ ...room, title: 'Changed' }))

    expect(result.rooms['r2']?.title).toBe('Changed')
    expect(result.rooms['r1']).toBe(dungeon.rooms['r1'])
    expect(result.rooms['r3']).toBe(dungeon.rooms['r3'])
    expect(result.roomOrder).toBe(dungeon.roomOrder)
    expect(result.passageways).toBe(dungeon.passageways)
  })

  it('returns the very same dungeon when the update returns the room it was given', () => {
    const dungeon = deepFreeze(createRowDungeonFixture(2))
    expect(withUpdatedRoom(dungeon, 'r1', (room) => room)).toBe(dungeon)
  })

  it('throws for a room that does not exist', () => {
    const dungeon = deepFreeze(createRowDungeonFixture(2))
    expect(() => withUpdatedRoom(dungeon, 'ghost', (room) => room)).toThrow(RangeError)
  })
})

describe('withRoomFeatures', () => {
  it('replaces the feature list of one room, sharing everything else', () => {
    const dungeon = deepFreeze(createRowDungeonFixture(2))
    const feature = createBlankFeature('f1', 'detail')

    const result = withRoomFeatures(dungeon, 'r1', (features) => [...features, feature])

    expect(result.rooms['r1']?.features).toEqual([feature])
    expect(result.rooms['r2']).toBe(dungeon.rooms['r2'])
    expect(result.passageways).toBe(dungeon.passageways)
  })

  it('returns the very same dungeon when the update returns the list it was given', () => {
    const dungeon = deepFreeze(createRowDungeonFixture(2))
    expect(withRoomFeatures(dungeon, 'r1', (features) => features)).toBe(dungeon)
  })

  it('throws for a room that does not exist', () => {
    const dungeon = deepFreeze(createRowDungeonFixture(2))
    expect(() => withRoomFeatures(dungeon, 'ghost', (features) => features)).toThrow(RangeError)
  })
})

describe('withFeatureParts', () => {
  it('replaces the part list of one feature, sharing everything else', () => {
    const dungeon = deepFreeze(createFeatureDungeonFixture())
    const part = createBlankPart('px', 'note')

    const result = withFeatureParts(dungeon, 'r1', 'fc', (parts) => [...parts, part])

    expect(result.rooms['r1']?.features[2]?.parts).toEqual([part])
    expect(result.rooms['r1']?.features[0]).toBe(dungeon.rooms['r1']?.features[0])
    expect(result.rooms['r2']).toBe(dungeon.rooms['r2'])
  })

  it('returns the very same dungeon when the update returns the list it was given', () => {
    const dungeon = deepFreeze(createFeatureDungeonFixture())
    expect(withFeatureParts(dungeon, 'r1', 'fa', (parts) => parts)).toBe(dungeon)
  })

  it('throws for an unknown room or feature', () => {
    const dungeon = deepFreeze(createFeatureDungeonFixture())
    expect(() => withFeatureParts(dungeon, 'ghost', 'fa', (parts) => parts)).toThrow(RangeError)
    expect(() => withFeatureParts(dungeon, 'r1', 'ghost', (parts) => parts)).toThrow(RangeError)
  })
})

describe('withUpdatedPassageway', () => {
  it('replaces one passageway with the result of the update, sharing everything else', () => {
    const dungeon = deepFreeze(createRowDungeonFixture(3))

    const result = withUpdatedPassageway(dungeon, 'p1', (passage) => ({ ...passage }))

    expect(result.passageways['p1']).not.toBe(dungeon.passageways['p1'])
    expect(result.passageways['p2']).toBe(dungeon.passageways['p2'])
    expect(result.rooms).toBe(dungeon.rooms)
    expect(result.roomOrder).toBe(dungeon.roomOrder)
  })

  it('returns the very same dungeon when the update returns the passageway it was given', () => {
    const dungeon = deepFreeze(createRowDungeonFixture(2))
    expect(withUpdatedPassageway(dungeon, 'p1', (passage) => passage)).toBe(dungeon)
  })

  it('throws for a passageway that does not exist', () => {
    const dungeon = deepFreeze(createRowDungeonFixture(2))
    expect(() => withUpdatedPassageway(dungeon, 'ghost', (passage) => passage)).toThrow(RangeError)
  })
})

describe('withSpecialRules', () => {
  it('replaces the special rules, sharing everything else', () => {
    const dungeon = deepFreeze(createRowDungeonFixture(2))
    const rule = { id: 's1', title: 'Rule', text: '' }

    const result = withSpecialRules(dungeon, (rules) => [...rules, rule])

    expect(result.overview.specialRules).toEqual([rule])
    expect(result.rooms).toBe(dungeon.rooms)
    expect(result.passageways).toBe(dungeon.passageways)
  })

  it('returns the very same dungeon when the update returns the list it was given', () => {
    const dungeon = deepFreeze(createRowDungeonFixture(2))
    expect(withSpecialRules(dungeon, (rules) => rules)).toBe(dungeon)
  })
})
