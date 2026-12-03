import { describe, expect, it } from 'vitest'
import { createRowDungeonFixture } from '../testing/fixtures'
import { deepFreeze } from '../testing/freeze'
import { validateDungeon } from '../validation/validate'
import { updateSign } from './updateSign'

/**
 * Creates a frozen dungeon of three rooms in a row, joined by `p1` (`r1` and `r2`) and `p2`
 * (`r2` and `r3`). Freezing means any attempt by a command to modify it throws.
 *
 * @returns The dungeon.
 */
function createStart() {
  return deepFreeze(createRowDungeonFixture(3))
}

describe('updateSign', () => {
  it('changes the sign seen from one room and leaves the other end alone', () => {
    const start = createStart()
    const result = updateSign(start, 'p1', 'r1', { text: 'Rats squeak.', hints: ['encounter'] })

    const passage = result.passageways['p1']
    expect(passage?.ends[0].sign).toEqual({ text: 'Rats squeak.', hints: ['encounter'] })
    expect(passage?.ends[1]).toBe(start.passageways['p1']?.ends[1])
    expect(result.passageways['p2']).toBe(start.passageways['p2'])
    expect(validateDungeon(result).ok).toBe(true)
  })

  it('edits the end in either room', () => {
    const result = updateSign(createStart(), 'p1', 'r2', { text: 'Water drips.' })
    expect(result.passageways['p1']?.ends[1].sign.text).toBe('Water drips.')
    expect(result.passageways['p1']?.ends[0].sign.text).toBe('')
  })

  it('returns the very same dungeon when nothing would change', () => {
    const start = createStart()
    expect(updateSign(start, 'p1', 'r1', {})).toBe(start)
    expect(updateSign(start, 'p1', 'r1', { text: '' })).toBe(start)
  })

  it('throws for a room not at either end, an unknown passageway or invalid hints', () => {
    const start = createStart()
    expect(() => updateSign(start, 'p1', 'r3', { text: 'x' })).toThrow(RangeError)
    expect(() => updateSign(start, 'ghost', 'r1', { text: 'x' })).toThrow(RangeError)
    expect(() => updateSign(start, 'p1', 'r1', { hints: ['treasure'] } as never)).toThrow(
      RangeError,
    )
  })
})
