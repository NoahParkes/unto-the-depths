import { describe, expect, it } from 'vitest'
import { contrastRatio, parseHexColor, relativeLuminance } from './contrast'

describe('parseHexColor', () => {
  it('reads six-digit and three-digit colours in either case', () => {
    expect(parseHexColor('#1a2b3c')).toEqual([26, 43, 60])
    expect(parseHexColor('#FFFFFF')).toEqual([255, 255, 255])
    expect(parseHexColor('#abc')).toEqual([170, 187, 204])
  })

  it('rejects anything that is not a hex colour', () => {
    for (const text of ['red', '#12', '#12345', '#1234567', '#gggggg', '', '123456']) {
      expect(() => parseHexColor(text)).toThrow(RangeError)
    }
  })
})

describe('relativeLuminance', () => {
  it('is 0 for black, 1 for white and about 0.22 for mid grey', () => {
    expect(relativeLuminance('#000000')).toBeCloseTo(0, 5)
    expect(relativeLuminance('#ffffff')).toBeCloseTo(1, 5)
    expect(relativeLuminance('#808080')).toBeCloseTo(0.216, 2)
  })
})

describe('contrastRatio', () => {
  it('is 21 for black on white and 1 for a colour on itself', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5)
    expect(contrastRatio('#336699', '#336699')).toBeCloseTo(1, 5)
  })

  it('does not depend on which colour is first', () => {
    for (const [a, b] of [
      ['#14110f', '#e8dfcf'],
      ['#7a1f24', '#f3ead8'],
      ['#00e5ff', '#121212'],
    ] as const) {
      expect(contrastRatio(a, b)).toBeCloseTo(contrastRatio(b, a), 10)
    }
  })

  it('puts the classic accessible grey just above 4.5 and the next grey down just below', () => {
    expect(contrastRatio('#767676', '#ffffff')).toBeCloseTo(4.54, 1)
    expect(contrastRatio('#767676', '#ffffff')).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio('#777777', '#ffffff')).toBeLessThan(4.5)
  })
})
