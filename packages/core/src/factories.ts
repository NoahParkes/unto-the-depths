import type { Cell } from './grid'
import type { Overview, SpecialRule } from './schema/dungeon'
import type { Feature, FeatureKind } from './schema/feature'
import type { PartKind, Part } from './schema/part'
import type { Passageway } from './schema/passageway'
import type { Id } from './schema/primitives'
import type { Room } from './schema/room'

/**
 * Creates an empty room: lit, with no text and no features.
 *
 * @param id The new room's ID.
 * @param cell The grid cell the room occupies.
 * @returns A new room.
 */
export function createBlankRoom(id: Id, cell: Cell): Room {
  return { id, title: '', description: '', dark: false, cell, features: [] }
}

/**
 * Creates an empty dungeon overview. A new object is returned on every call.
 *
 * @returns An overview with no text and no special rules.
 */
export function createBlankOverview(): Overview {
  return { premise: '', adapting: '', specialRules: [] }
}

/**
 * Creates a passageway between two rooms, with an empty sign at each end.
 *
 * @param id The new passageway's ID.
 * @param roomA The room at the first end.
 * @param roomB The room at the second end.
 * @returns A new passageway.
 */
export function createBlankPassageway(id: Id, roomA: Id, roomB: Id): Passageway {
  return {
    id,
    ends: [
      { roomId: roomA, sign: { text: '', hints: [] } },
      { roomId: roomB, sign: { text: '', hints: [] } },
    ],
  }
}

/**
 * Creates an empty feature of a given kind, with starting values that make it valid.
 *
 * @param id The new feature's ID.
 * @param kind The kind of feature to create.
 * @returns A new feature with no text and no parts.
 */
export function createBlankFeature(id: Id, kind: FeatureKind): Feature {
  const base = { id, title: '', text: '', parts: [] }
  switch (kind) {
    case 'encounter':
      return { ...base, kind, creatures: [] }
    case 'roomTrap':
      return { ...base, kind, hidden: 1 }
    case 'detail':
      return { ...base, kind, trapped: false }
  }
}

/**
 * Creates an empty part of a given kind, with starting values that make it valid.
 * A check needs an ability, so a new one starts with the first ability for the author to change.
 *
 * @param id The new part's ID.
 * @param kind The kind of part to create.
 * @returns A new part with no text.
 */
export function createBlankPart(id: Id, kind: PartKind): Part {
  switch (kind) {
    case 'note':
      return { id, kind, text: '' }
    case 'check':
      return { id, kind, check: { ability: 'MIGHT', tags: [] } }
    case 'trigger':
    case 'effect':
    case 'disarm':
      return { id, kind, text: '' }
    case 'item':
      return { id, kind, name: '' }
  }
}

/**
 * Creates an empty special rule.
 *
 * @param id The new rule's ID.
 * @returns A new special rule with no title and no text.
 */
export function createBlankSpecialRule(id: Id): SpecialRule {
  return { id, title: '', text: '' }
}
