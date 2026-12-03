import { describe, expect, it } from 'vitest'
import { createBlankOverview, createBlankPassageway, createBlankRoom } from './factories'

describe('createBlankRoom', () => {
  it('builds an empty lit room at the given cell', () => {
    expect(createBlankRoom('r1', { col: 2, row: -1 })).toEqual({
      id: 'r1',
      title: '',
      description: '',
      dark: false,
      cell: { col: 2, row: -1 },
      features: [],
    })
  })
})

describe('createBlankOverview', () => {
  it('returns a new empty overview on every call', () => {
    const first = createBlankOverview()
    expect(first).toEqual({ premise: '', adapting: '', specialRules: [] })
    expect(createBlankOverview()).not.toBe(first)
  })
})

describe('createBlankPassageway', () => {
  it('joins the two rooms in the order given, with empty signs', () => {
    expect(createBlankPassageway('p1', 'a', 'b')).toEqual({
      id: 'p1',
      ends: [
        { roomId: 'a', sign: { text: '', hints: [] } },
        { roomId: 'b', sign: { text: '', hints: [] } },
      ],
    })
  })
})
