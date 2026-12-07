import type { Check } from '@utd/core'
import { describe, expect, it } from 'vitest'
import {
  KNOWN_SKILLS,
  KNOWN_TAGS,
  formatTagList,
  newCheck,
  parseTagList,
  updateCheck,
} from './checkEdits.ts'

const base: Check = { ability: 'AGILITY', skill: 'ACROBATICS', target: 14, tags: ['SLOW'] }

describe('newCheck', () => {
  it('starts valid, and is a new object each time', () => {
    expect(newCheck()).toEqual({ ability: 'MIGHT', tags: [] })
    expect(newCheck()).not.toBe(newCheck())
  })
})

describe('parseTagList and formatTagList', () => {
  it('trim tags, drop empty and repeated ones, and round trip a clean list', () => {
    expect(parseTagList(' SLOW , LOUD,, SLOW ,')).toEqual(['SLOW', 'LOUD'])
    expect(parseTagList('')).toEqual([])
    expect(formatTagList(['SLOW', 'LOUD'])).toBe('SLOW, LOUD')
    expect(parseTagList(formatTagList(['SLOW', 'LOUD']))).toEqual(['SLOW', 'LOUD'])
  })
})

describe('updateCheck', () => {
  it('changes the ability, keeping the rest', () => {
    expect(updateCheck(base, { ability: 'SPIRIT' })).toEqual({ ...base, ability: 'SPIRIT' })
  })

  it('sets the skill trimmed, and removes it when emptied or null', () => {
    expect(updateCheck(base, { skill: '  STEALTH ' }).skill).toBe('STEALTH')
    for (const skill of ['', '   ', null]) {
      const result = updateCheck(base, { skill })
      expect('skill' in result).toBe(false)
    }
  })

  it('sets and removes the target number', () => {
    expect(updateCheck(base, { target: 16 }).target).toBe(16)
    const result = updateCheck(base, { target: null })
    expect('target' in result).toBe(false)
  })

  it('replaces the tags, without sharing the list it was given', () => {
    const tags = ['LOUD']
    const result = updateCheck(base, { tags })
    expect(result.tags).toEqual(['LOUD'])
    expect(result.tags).not.toBe(tags)
  })

  it('returns the very same check when nothing ends up different', () => {
    expect(updateCheck(base, {})).toBe(base)
    expect(updateCheck(base, { ability: base.ability })).toBe(base)
    expect(updateCheck(base, { skill: 'ACROBATICS', target: 14, tags: ['SLOW'] })).toBe(base)
    expect(updateCheck({ ability: 'MIGHT', tags: [] }, { skill: ' ' })).toEqual({
      ability: 'MIGHT',
      tags: [],
    })
  })
})

describe('suggestions', () => {
  it('are upper case and have no repeats', () => {
    for (const list of [KNOWN_SKILLS, KNOWN_TAGS]) {
      expect(new Set(list).size).toBe(list.length)
      for (const name of list) expect(name).toBe(name.toUpperCase())
    }
  })
})
