import { describe, expect, it } from 'vitest'
import { RoomSchema, type Room } from './room'

const ROOM: Room = {
  id: 'r1',
  title: 'Slimy Crossroads',
  description: 'The entrance pipe leads north to a square chamber.',
  dark: true,
  cell: { col: 0, row: 0 },
  features: [
    {
      id: 'f1',
      kind: 'detail',
      title: 'Ladder',
      text: 'An iron ladder.',
      parts: [],
      trapped: false,
    },
  ],
}

describe('RoomSchema', () => {
  it('accepts a populated room, a room with no features and blank text', () => {
    expect(RoomSchema.safeParse(ROOM).success).toBe(true)
    expect(RoomSchema.safeParse({ ...ROOM, features: [] }).success).toBe(true)
    expect(RoomSchema.safeParse({ ...ROOM, title: '', description: '' }).success).toBe(true)
  })

  it('accepts cells with negative coordinates', () => {
    expect(RoomSchema.safeParse({ ...ROOM, cell: { col: -2, row: -5 } }).success).toBe(true)
  })

  it('rejects a room that is missing any field', () => {
    for (const key of Object.keys(ROOM)) {
      const incomplete = Object.fromEntries(Object.entries(ROOM).filter(([name]) => name !== key))
      expect(RoomSchema.safeParse(incomplete).success).toBe(false)
    }
  })

  it('rejects wrongly typed fields, invalid cells, invalid features and unknown fields', () => {
    expect(RoomSchema.safeParse({ ...ROOM, dark: 'yes' }).success).toBe(false)
    expect(RoomSchema.safeParse({ ...ROOM, cell: { col: 0.5, row: 0 } }).success).toBe(false)
    expect(
      RoomSchema.safeParse({ ...ROOM, features: [{ id: 'f1', kind: 'riddle' }] }).success,
    ).toBe(false)
    expect(RoomSchema.safeParse({ ...ROOM, number: 3 }).success).toBe(false)
  })
})
