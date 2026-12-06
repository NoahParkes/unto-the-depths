import { describe, expect, it } from 'vitest'
import {
  UNTITLED_DUNGEON,
  copyTitle,
  describeRooms,
  dungeonLabel,
  formatTimestamp,
} from './labels.ts'

describe('dungeonLabel', () => {
  it('gives the title, or the untitled name when it is empty or only spaces', () => {
    expect(dungeonLabel({ title: 'Echoing Cistern' })).toBe('Echoing Cistern')
    expect(dungeonLabel({ title: '  Echoing Cistern  ' })).toBe('Echoing Cistern')
    expect(dungeonLabel({ title: '' })).toBe(UNTITLED_DUNGEON)
    expect(dungeonLabel({ title: '   ' })).toBe(UNTITLED_DUNGEON)
  })
})

describe('describeRooms', () => {
  it('uses the singular for one room and the plural otherwise', () => {
    expect(describeRooms(1)).toBe('1 room')
    expect(describeRooms(0)).toBe('0 rooms')
    expect(describeRooms(12)).toBe('12 rooms')
  })
})

describe('copyTitle', () => {
  it('adds the word copy, and names an untitled original', () => {
    expect(copyTitle('Echoing Cistern')).toBe('Echoing Cistern (copy)')
    expect(copyTitle('  Echoing Cistern ')).toBe('Echoing Cistern (copy)')
    expect(copyTitle('')).toBe(`${UNTITLED_DUNGEON} (copy)`)
  })
})

describe('formatTimestamp', () => {
  it('writes a readable date and time in the language asked for', () => {
    const text = formatTimestamp(Date.UTC(2026, 11, 6, 12, 0), 'en-US')
    expect(text).toContain('Dec')
    expect(text).toContain('2026')
  })
})
