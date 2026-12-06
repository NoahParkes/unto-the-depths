import * as fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { codesOf, pathsOf } from '../testing/issues'
import {
  createDungeonFixture,
  createLooseRoomDungeonFixture,
  createRoomFixture,
} from '../testing/fixtures'
import { PROPERTY_OPTIONS } from '../testing/moves'
import { CURRENT_SCHEMA_VERSION } from '../schema/version'
import { parseDungeon, parseDungeonJson } from './parseDungeon'

describe('parseDungeon', () => {
  it('accepts a valid dungeon with no warnings and no migration', () => {
    const dungeon = createDungeonFixture()
    const result = parseDungeon(dungeon)
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.dungeon).toEqual(dungeon)
      expect(result.warnings).toEqual([])
      expect(result.migratedFrom).toBeUndefined()
    }
  })

  it('keeps the warnings for a dungeon that is valid but has a room that cannot be reached', () => {
    const result = parseDungeon(createLooseRoomDungeonFixture())
    expect(result.ok).toBe(true)
    if (result.ok) expect(codesOf(result.warnings)).toEqual(['room-unreachable'])
  })

  it('reports input that is not an object', () => {
    const result = parseDungeon(null)
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(codesOf(result.issues)).toEqual(['document-not-object'])
      expect(pathsOf(result.issues)).toEqual([[]])
    }
  })

  it('reports a missing or invalid schema version', () => {
    for (const schemaVersion of [undefined, '1', 0]) {
      const input: Record<string, unknown> = { ...createDungeonFixture() }
      if (schemaVersion === undefined) delete input['schemaVersion']
      else input['schemaVersion'] = schemaVersion

      const result = parseDungeon(input)
      expect(result.ok).toBe(false)
      if (!result.ok) {
        expect(codesOf(result.issues)).toEqual(['version-invalid'])
        expect(pathsOf(result.issues)).toEqual([['schemaVersion']])
      }
    }
  })

  it('refuses a document from a newer version of the app', () => {
    const result = parseDungeon({
      ...createDungeonFixture(),
      schemaVersion: CURRENT_SCHEMA_VERSION + 1,
    })
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(codesOf(result.issues)).toEqual(['version-too-new'])
      expect(result.issues[0]?.message).toContain('Update the app')
    }
  })

  it('reports schema problems with their paths', () => {
    const result = parseDungeon({ ...createDungeonFixture(), hostilityTier: 9 })
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(codesOf(result.issues)).toEqual(['schema-invalid'])
      expect(pathsOf(result.issues)).toEqual([['hostilityTier']])
    }
  })

  it('reports whole-document problems in a document that matches the schema', () => {
    const dungeon = createDungeonFixture()
    dungeon.rooms['r2'] = createRoomFixture('r2', { col: 0, row: 0 })
    const result = parseDungeon(dungeon)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(codesOf(result.issues)).toContain('room-overlap')
  })

  it('never throws, and never accepts input of any other shape', () => {
    fc.assert(
      fc.property(fc.anything(), (input) => {
        expect(parseDungeon(input).ok).toBe(false)
      }),
      PROPERTY_OPTIONS,
    )
  })
})

describe('parseDungeonJson', () => {
  it('parses JSON text for a valid dungeon', () => {
    const dungeon = createDungeonFixture()
    const result = parseDungeonJson(JSON.stringify(dungeon))
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.dungeon).toEqual(dungeon)
  })

  it('reports text that is not JSON', () => {
    for (const text of ['', '{', 'not json', "{'a': 1}"]) {
      const result = parseDungeonJson(text)
      expect(result.ok).toBe(false)
      if (!result.ok) expect(codesOf(result.issues)).toEqual(['json-invalid'])
    }
  })

  it('reports JSON that is valid but is not a dungeon', () => {
    for (const text of ['42', 'null', '[]', '"text"']) {
      const result = parseDungeonJson(text)
      expect(result.ok).toBe(false)
      if (!result.ok) expect(codesOf(result.issues)).toEqual(['document-not-object'])
    }
  })

  it('does not let a __proto__ key reach the shared object prototype', () => {
    const result = parseDungeonJson('{"__proto__": {"polluted": true}, "schemaVersion": 1}')
    expect(result.ok).toBe(false)
    expect(Object.hasOwn(Object.prototype, 'polluted')).toBe(false)
    expect(({} as Record<string, unknown>)['polluted']).toBeUndefined()
  })
})
