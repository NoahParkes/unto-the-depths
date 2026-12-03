import { describe, expect, it } from 'vitest'
import { createRowDungeonFixture } from '../testing/fixtures'
import { deepFreeze } from '../testing/freeze'
import { validateDungeon } from '../validation/validate'
import { updateRoom } from './updateRoom'

/**
 * Creates a frozen dungeon of three rooms in a row, so any mutation by a command throws.
 *
 * @returns The dungeon.
 */
function createStart() {
  return deepFreeze(createRowDungeonFixture(3))
}

describe('updateRoom', () => {
  it('changes only the fields that are given, including blank text and turning darkness off', () => {
    const start = createStart()
    const titled = updateRoom(start, 'r2', { title: 'Slimy Crossroads', description: 'A pipe.' })
    expect(titled.rooms['r2']).toMatchObject({
      title: 'Slimy Crossroads',
      description: 'A pipe.',
      dark: true,
    })

    const cleared = updateRoom(titled, 'r2', { title: '', dark: false })
    expect(cleared.rooms['r2']).toMatchObject({ title: '', description: 'A pipe.', dark: false })
    expect(validateDungeon(cleared).ok).toBe(true)
  })

  it('returns the very same dungeon when nothing would change', () => {
    const start = createStart()
    expect(updateRoom(start, 'r1', {})).toBe(start)
    expect(updateRoom(start, 'r1', { title: '', dark: true })).toBe(start)
  })

  it('ignores fields that cannot be edited this way', () => {
    const start = createStart()
    const untyped = { title: '', id: 'hacked', cell: { col: 9, row: 9 }, features: [] }
    expect(updateRoom(start, 'r1', untyped)).toBe(start)
  })

  it('shares every other room, the passageways and the room order with the input', () => {
    const start = createStart()
    const result = updateRoom(start, 'r2', { title: 'Changed' })
    expect(result.rooms['r1']).toBe(start.rooms['r1'])
    expect(result.rooms['r3']).toBe(start.rooms['r3'])
    expect(result.passageways).toBe(start.passageways)
    expect(result.roomOrder).toBe(start.roomOrder)
  })

  it('throws for a room that is not in the dungeon, including names inherited from Object', () => {
    expect(() => updateRoom(createStart(), 'ghost', { title: 'x' })).toThrow(RangeError)
    expect(() => updateRoom(createStart(), 'constructor', { title: 'x' })).toThrow(RangeError)
  })

  it('throws when the patch would make the room invalid', () => {
    expect(() => updateRoom(createStart(), 'r1', { title: null } as never)).toThrow(RangeError)
  })
})
