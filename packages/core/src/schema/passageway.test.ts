import { describe, expect, it } from 'vitest'
import {
  PassagewaySchema,
  SignSchema,
  endAt,
  otherEnd,
  passageConnects,
  type Passageway,
} from './passageway'

/**
 * Builds a passageway between two rooms, with empty signs at both ends.
 *
 * @param roomA The room at the first end.
 * @param roomB The room at the second end.
 * @returns A passageway fixture.
 */
function createPassage(roomA: string, roomB: string): Passageway {
  return {
    id: 'passage-1',
    ends: [
      { roomId: roomA, sign: { text: '', hints: [] } },
      { roomId: roomB, sign: { text: '', hints: [] } },
    ],
  }
}

describe('SignSchema', () => {
  it('accepts empty text with no hints, and known hints', () => {
    expect(SignSchema.safeParse({ text: '', hints: [] }).success).toBe(true)
    expect(SignSchema.safeParse({ text: 'Rats squeak.', hints: ['encounter'] }).success).toBe(true)
  })

  it('rejects unknown hints and a missing hints list', () => {
    expect(SignSchema.safeParse({ text: '', hints: ['treasure'] }).success).toBe(false)
    expect(SignSchema.safeParse({ text: '' }).success).toBe(false)
  })
})

describe('PassagewaySchema', () => {
  it('accepts a passageway between two different rooms', () => {
    expect(PassagewaySchema.safeParse(createPassage('a', 'b')).success).toBe(true)
  })

  it('rejects a passageway that starts and ends in the same room', () => {
    expect(PassagewaySchema.safeParse(createPassage('a', 'a')).success).toBe(false)
  })

  it('rejects the wrong number of ends and empty room ids', () => {
    const passage = createPassage('a', 'b')
    expect(PassagewaySchema.safeParse({ ...passage, ends: [passage.ends[0]] }).success).toBe(false)
    expect(PassagewaySchema.safeParse(createPassage('', 'b')).success).toBe(false)
  })
})

describe('passageConnects', () => {
  it('is true for either end and false for any other room', () => {
    const passage = createPassage('a', 'b')
    expect(passageConnects(passage, 'a')).toBe(true)
    expect(passageConnects(passage, 'b')).toBe(true)
    expect(passageConnects(passage, 'c')).toBe(false)
  })
})

describe('otherEnd', () => {
  it('returns the end on the opposite side from the given room', () => {
    const passage = createPassage('a', 'b')
    expect(otherEnd(passage, 'a')?.roomId).toBe('b')
    expect(otherEnd(passage, 'b')?.roomId).toBe('a')
  })

  it('returns undefined when the passageway does not attach to the room', () => {
    expect(otherEnd(createPassage('a', 'b'), 'c')).toBeUndefined()
  })
})

describe('endAt', () => {
  it('returns the end attached to the given room, whichever side it is on', () => {
    const passage = createPassage('a', 'b')
    expect(endAt(passage, 'a')).toBe(passage.ends[0])
    expect(endAt(passage, 'b')).toBe(passage.ends[1])
  })

  it('returns undefined when the passageway does not attach to the room', () => {
    expect(endAt(createPassage('a', 'b'), 'c')).toBeUndefined()
  })
})
