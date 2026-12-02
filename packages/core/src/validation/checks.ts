import type { Dungeon } from '../schema/dungeon'
import { findDuplicates } from '../util/duplicates'
import { createIssue, type IssuePath, type ValidationIssue } from './issue'

/**
 * A check that inspects a whole dungeon and reports any problems it finds.
 */
export type DungeonCheck = (dungeon: Dungeon) => ValidationIssue[]

/**
 * An ID found in the document, together with where it was found.
 *
 * @argument id The ID itself.
 * @argument path The location of the ID.
 */
interface IdEntry {
  readonly id: string
  readonly path: IssuePath
}

/**
 * Checks that the room order lists every room exactly once and only rooms that exist.
 * Rooms are looked up by their table key, and {@link checkTableKeys} confirms the keys match the IDs.
 *
 * @param dungeon The dungeon to check.
 * @returns One issue for each repeated, unknown or missing room.
 */
export function checkRoomOrder(dungeon: Dungeon): ValidationIssue[] {
  const issues: ValidationIssue[] = []

  for (const id of findDuplicates(dungeon.roomOrder)) {
    const message = `Room '${id}' appears more than once in the room order`
    issues.push(createIssue('room-order-duplicate', message, ['roomOrder']))
  }

  dungeon.roomOrder.forEach((id, index) => {
    if (!Object.hasOwn(dungeon.rooms, id)) {
      const message = `The room order lists '${id}', which does not exist`
      issues.push(createIssue('room-order-unknown-room', message, ['roomOrder', index]))
    }
  })

  const ordered = new Set(dungeon.roomOrder)
  for (const id of Object.keys(dungeon.rooms)) {
    if (!ordered.has(id)) {
      const message = `Room '${id}' is missing from the room order`
      issues.push(createIssue('room-missing-from-order', message, ['rooms', id]))
    }
  }

  return issues
}

/**
 * Checks that every entry in a table is stored under its own ID.
 *
 * @param tableName The name of the table, used in messages and paths.
 * @param table The table to check, keyed by ID.
 * @returns One issue for each entry stored under a different key.
 */
function checkKeysMatchIds(
  tableName: 'rooms' | 'passageways',
  table: Readonly<Record<string, { readonly id: string }>>,
): ValidationIssue[] {
  return Object.entries(table)
    .filter(([key, entity]) => entity.id !== key)
    .map(([key, entity]) => {
      const message = `${tableName} entry '${key}' contains the ID '${entity.id}'`
      return createIssue('table-key-mismatch', message, [tableName, key, 'id'])
    })
}

/**
 * Checks that the rooms and passageways tables are keyed by the IDs of their entries.
 *
 * @param dungeon The dungeon to check.
 * @returns One issue for each entry stored under a different key.
 */
export function checkTableKeys(dungeon: Dungeon): ValidationIssue[] {
  return [
    ...checkKeysMatchIds('rooms', dungeon.rooms),
    ...checkKeysMatchIds('passageways', dungeon.passageways),
  ]
}

/**
 * Lists every ID in the document, in document order, with its location.
 *
 * @param dungeon The dungeon to read.
 * @returns The dungeon, special rule, room, feature, part and passageway IDs.
 */
function collectIds(dungeon: Dungeon): IdEntry[] {
  const entries: IdEntry[] = [{ id: dungeon.id, path: ['id'] }]

  dungeon.overview.specialRules.forEach((rule, index) => {
    entries.push({ id: rule.id, path: ['overview', 'specialRules', index, 'id'] })
  })

  for (const [roomKey, room] of Object.entries(dungeon.rooms)) {
    entries.push({ id: room.id, path: ['rooms', roomKey, 'id'] })
    room.features.forEach((feature, featureIndex) => {
      const featurePath = ['rooms', roomKey, 'features', featureIndex] as const
      entries.push({ id: feature.id, path: [...featurePath, 'id'] })
      feature.parts.forEach((part, partIndex) => {
        entries.push({ id: part.id, path: [...featurePath, 'parts', partIndex, 'id'] })
      })
    })
  }

  for (const [key, passage] of Object.entries(dungeon.passageways)) {
    entries.push({ id: passage.id, path: ['passageways', key, 'id'] })
  }

  return entries
}

/**
 * Checks that no ID is used by more than one entity anywhere in the document.
 *
 * @param dungeon The dungeon to check.
 * @returns One issue for every occurrence of an ID that is used more than once.
 */
export function checkUniqueIds(dungeon: Dungeon): ValidationIssue[] {
  const entries = collectIds(dungeon)
  const repeated = new Set(findDuplicates(entries.map((entry) => entry.id)))
  return entries
    .filter((entry) => repeated.has(entry.id))
    .map((entry) =>
      createIssue('duplicate-id', `The ID '${entry.id}' is used more than once`, entry.path),
    )
}
