import { describe, expect, it } from 'vitest'
import {
  FORCED_COLOR_KEYWORDS,
  baseTokensToCss,
  buildStylesheet,
  cssVariableName,
  forcedColorsToCss,
  themeToCss,
} from './css'
import { THEMES, getTheme } from './themes'
import { BASE_TOKENS, COLOR_ROLES } from './tokens'

/**
 * The system colour keywords the forced-colours rule may use.
 */
const SYSTEM_COLOURS = [
  'Canvas',
  'CanvasText',
  'ButtonText',
  'ButtonFace',
  'LinkText',
  'GrayText',
  'Highlight',
  'HighlightText',
  'ButtonBorder',
  'Field',
  'FieldText',
  'VisitedText',
  'ActiveText',
]

describe('cssVariableName', () => {
  it('turns a role into a kebab-case custom property name', () => {
    expect(cssVariableName('surface')).toBe('--color-surface')
    expect(cssVariableName('surfaceRaised')).toBe('--color-surface-raised')
    expect(cssVariableName('textOnAccent')).toBe('--color-text-on-accent')
  })
})

describe('baseTokensToCss', () => {
  it('writes every token as a custom property on the root', () => {
    const css = baseTokensToCss()
    expect(css.startsWith(':root {\n')).toBe(true)
    expect(css.endsWith('\n}')).toBe(true)
    for (const [name, value] of Object.entries(BASE_TOKENS)) {
      expect(css).toContain(`  --${name}: ${value};`)
    }
  })
})

describe('themeToCss', () => {
  it('writes a rule for the theme with its colour scheme and every role', () => {
    const gothic = getTheme('gothic')
    const css = themeToCss(gothic)
    expect(css.startsWith(':root[data-theme="gothic"] {\n')).toBe(true)
    expect(css).toContain('  color-scheme: dark;')
    for (const role of COLOR_ROLES) {
      expect(css).toContain(`  ${cssVariableName(role)}: ${gothic.colors[role]};`)
    }
  })

  it('uses theme identifiers that are safe inside an attribute selector', () => {
    for (const theme of THEMES) expect(theme.id).toMatch(/^[a-z][a-z0-9-]*$/)
  })
})

describe('forcedColorsToCss', () => {
  it('maps every role to a system colour inside a forced-colours media query', () => {
    const css = forcedColorsToCss()
    expect(css.startsWith('@media (forced-colors: active) {')).toBe(true)
    expect(css).toContain(':root[data-theme] {')
    for (const role of COLOR_ROLES) {
      expect(SYSTEM_COLOURS).toContain(FORCED_COLOR_KEYWORDS[role])
      expect(css).toContain(`${cssVariableName(role)}: ${FORCED_COLOR_KEYWORDS[role]};`)
    }
  })
})

describe('buildStylesheet', () => {
  it('puts the shared tokens first, then each theme once, then the forced-colours rule, and is repeatable', () => {
    const css = buildStylesheet(THEMES)
    expect(buildStylesheet(THEMES)).toBe(css)
    expect(css.endsWith('\n')).toBe(true)

    const positions = [
      css.indexOf(':root {'),
      ...THEMES.map((theme) => css.indexOf(`:root[data-theme="${theme.id}"] {`)),
      css.indexOf('@media (forced-colors: active)'),
    ]
    expect(positions.every((position) => position >= 0)).toBe(true)
    expect(positions).toEqual([...positions].sort((a, b) => a - b))
    for (const theme of THEMES) {
      expect(css.split(`:root[data-theme="${theme.id}"] {`)).toHaveLength(2)
    }
  })
})
