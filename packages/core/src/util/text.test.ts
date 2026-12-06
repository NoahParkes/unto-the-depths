import { describe, expect, it } from 'vitest'
import { compareText, toAlphabeticLabel } from './text'

describe('toAlphabeticLabel', () => {
  it('labels the first 26 positions A to Z', () => {
    expect(toAlphabeticLabel(0)).toBe('A')
    expect(toAlphabeticLabel(1)).toBe('B')
    expect(toAlphabeticLabel(25)).toBe('Z')
  })

  it('continues with AA, AB and so on, like spreadsheet columns', () => {
    expect([26, 27, 51, 52, 701, 702].map(toAlphabeticLabel)).toEqual([
      'AA',
      'AB',
      'AZ',
      'BA',
      'ZZ',
      'AAA',
    ])
  })

  it('throws for positions that are negative or not whole numbers', () => {
    for (const index of [-1, 1.5, Number.NaN]) {
      expect(() => toAlphabeticLabel(index)).toThrow(RangeError)
    }
  })
})

describe('compareText', () => {
  it('orders by code unit, so capitals come before lowercase letters, and returns 0 for equal text', () => {
    expect(['b', 'a', 'B'].sort(compareText)).toEqual(['B', 'a', 'b'])
    expect(compareText('same', 'same')).toBe(0)
  })
})
