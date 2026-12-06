import { describe, expect, it } from 'vitest'
import { contrastRatio, parseHexColor, relativeLuminance } from './contrast'
import { CONTRAST_MINIMUMS, findContrastFailures } from './requirements'
import { DEFAULT_THEME_ID, THEME_IDS, THEMES, getTheme } from './themes'
import { COLOR_ROLES } from './tokens'

describe('THEMES', () => {
  it('has one theme for each identifier, a label and a colour scheme, and a default that exists', () => {
    expect(THEMES.map((theme) => theme.id)).toEqual([...THEME_IDS])
    for (const theme of THEMES) {
      expect(theme.label.trim()).not.toBe('')
      expect(['dark', 'light']).toContain(theme.colorScheme)
    }
    expect(getTheme(DEFAULT_THEME_ID).id).toBe(DEFAULT_THEME_ID)
  })

  it('gives every role a valid hex colour in every theme', () => {
    for (const theme of THEMES) {
      for (const role of COLOR_ROLES) {
        expect(() => parseHexColor(theme.colors[role])).not.toThrow()
      }
    }
  })

  for (const theme of THEMES) {
    it(`meets every contrast requirement in the ${theme.id} theme`, () => {
      expect(findContrastFailures(theme)).toEqual([])
    })
  }

  it('draws text lighter than its surface in dark themes', () => {
    for (const theme of THEMES.filter((candidate) => candidate.colorScheme === 'dark')) {
      expect(relativeLuminance(theme.colors.text)).toBeGreaterThan(
        relativeLuminance(theme.colors.surface),
      )
    }
  })

  it('gives the four game roles different colours within each theme', () => {
    for (const theme of THEMES) {
      const colours = [
        theme.colors.trap,
        theme.colors.encounter,
        theme.colors.sign,
        theme.colors.dark,
      ]
      expect(new Set(colours).size).toBe(colours.length)
    }
  })

  it('asks more of the high-contrast theme than of the gothic one, and the high-contrast theme delivers', () => {
    expect(CONTRAST_MINIMUMS['high-contrast'].text).toBeGreaterThan(CONTRAST_MINIMUMS.gothic.text)
    const highContrast = getTheme('high-contrast')
    expect(
      contrastRatio(highContrast.colors.text, highContrast.colors.surface),
    ).toBeGreaterThanOrEqual(CONTRAST_MINIMUMS['high-contrast'].text)
  })
})
