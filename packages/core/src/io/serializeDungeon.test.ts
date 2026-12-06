import { describe, expect, it } from 'vitest'
import { createEchoingCisternFixture } from '../testing/echoingCistern'
import { parseDungeonJson } from './parseDungeon'
import { serializeDungeon } from './serializeDungeon'

describe('serializeDungeon', () => {
  it('produces text that reads back to an equal dungeon, with no warnings and no migration', () => {
    const original = createEchoingCisternFixture()
    expect(parseDungeonJson(serializeDungeon(original))).toEqual({
      ok: true,
      dungeon: original,
      warnings: [],
      migratedFrom: undefined,
    })
  })

  it('is deterministic, indented by default and compact on request', () => {
    const text = serializeDungeon(createEchoingCisternFixture())
    expect(serializeDungeon(createEchoingCisternFixture())).toBe(text)
    expect(text.startsWith('{\n  "schemaVersion": 1,')).toBe(true)
    expect(serializeDungeon(createEchoingCisternFixture(), 0)).not.toContain('\n')
  })
})
