import { describe, expect, it } from 'vitest'
import type { Cell } from '../grid'
import { DungeonSchema, MAX_HOSTILITY_TIER, MIN_HOSTILITY_TIER, type Dungeon } from './dungeon'
import type { Room } from './room'
import { CURRENT_SCHEMA_VERSION } from './version'

/**
 * Builds an empty, unlit room.
 *
 * @param id The room's ID.
 * @param cell The room's position on the grid.
 * @returns A room fixture with no features.
 */
function createRoom(id: string, cell: Cell): Room {
  return { id, title: '', description: '', dark: true, cell, features: [] }
}

const DUNGEON: Dungeon = {
  schemaVersion: CURRENT_SCHEMA_VERSION,
  id: 'd1',
  title: 'Echoing Cistern',
  hostilityTier: 0,
  overview: {
    premise: 'A ship floats gently into a harbor.',
    adapting: '',
    specialRules: [
      { id: 's1', title: 'The Rats Guide It', text: 'Swarms of small, dark creatures.' },
    ],
  },
  roomOrder: ['r1', 'r2'],
  rooms: {
    r1: createRoom('r1', { col: 0, row: 0 }),
    r2: createRoom('r2', { col: 0, row: -1 }),
  },
  passageways: {
    p1: {
      id: 'p1',
      ends: [
        { roomId: 'r1', sign: { text: 'A trickle of water.', hints: [] } },
        { roomId: 'r2', sign: { text: '', hints: [] } },
      ],
    },
  },
}

describe('DungeonSchema', () => {
  it('accepts a populated dungeon and a minimal one with a single room', () => {
    expect(DungeonSchema.safeParse(DUNGEON).success).toBe(true)
    const minimal = {
      ...DUNGEON,
      roomOrder: ['r1'],
      rooms: { r1: createRoom('r1', { col: 0, row: 0 }) },
      passageways: {},
    }
    expect(DungeonSchema.safeParse(minimal).success).toBe(true)
  })

  it('accepts the lowest and highest hostility tiers and rejects anything else', () => {
    for (const hostilityTier of [MIN_HOSTILITY_TIER, MAX_HOSTILITY_TIER]) {
      expect(DungeonSchema.safeParse({ ...DUNGEON, hostilityTier }).success).toBe(true)
    }
    for (const hostilityTier of [MIN_HOSTILITY_TIER - 1, MAX_HOSTILITY_TIER + 1, 2.5]) {
      expect(DungeonSchema.safeParse({ ...DUNGEON, hostilityTier }).success).toBe(false)
    }
  })

  it('rejects a document that is not at the current schema version', () => {
    const schemaVersion = CURRENT_SCHEMA_VERSION + 1
    expect(DungeonSchema.safeParse({ ...DUNGEON, schemaVersion }).success).toBe(false)
  })

  it('rejects an empty room order and entity tables keyed by an empty id', () => {
    expect(DungeonSchema.safeParse({ ...DUNGEON, roomOrder: [] }).success).toBe(false)
    const room = createRoom('r1', { col: 0, row: 0 })
    expect(DungeonSchema.safeParse({ ...DUNGEON, rooms: { '': room } }).success).toBe(false)
  })

  it('rejects a dungeon that is missing any field', () => {
    for (const key of Object.keys(DUNGEON)) {
      const incomplete = Object.fromEntries(
        Object.entries(DUNGEON).filter(([name]) => name !== key),
      )
      expect(DungeonSchema.safeParse(incomplete).success).toBe(false)
    }
  })

  it('rejects unknown fields, such as a stored entrance room', () => {
    expect(DungeonSchema.safeParse({ ...DUNGEON, entranceRoomId: 'r1' }).success).toBe(false)
  })
})
