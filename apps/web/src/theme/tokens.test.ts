import { describe, expect, it } from 'vitest'
import { parseHexColor } from './contrast'
import { BASE_TOKENS, COLOR_ROLES, DECORATIVE_ROLES, PALETTE, TOKEN_NAME_PATTERN } from './tokens'

describe('COLOR_ROLES', () => {
  it('has unique camel-case names, and the decorative roles are among them', () => {
    expect(new Set(COLOR_ROLES).size).toBe(COLOR_ROLES.length)
    for (const role of COLOR_ROLES) expect(role).toMatch(/^[a-z][a-zA-Z]*$/)
    for (const role of DECORATIVE_ROLES) expect(COLOR_ROLES).toContain(role)
  })
})

describe('PALETTE', () => {
  it('holds only valid hex colours', () => {
    for (const hex of Object.values(PALETTE)) expect(() => parseHexColor(hex)).not.toThrow()
  })
})

describe('BASE_TOKENS', () => {
  it('has well-formed names and non-empty values', () => {
    for (const [name, value] of Object.entries(BASE_TOKENS)) {
      expect(name).toMatch(TOKEN_NAME_PATTERN)
      expect(value.trim()).not.toBe('')
    }
  })

  it('meets the text spacing, focus and target size guidance it is meant to', () => {
    expect(Number(BASE_TOKENS['line-height-body'])).toBeGreaterThanOrEqual(1.5)
    expect(Number.parseFloat(BASE_TOKENS['focus-width'] ?? '0')).toBeGreaterThanOrEqual(2)
    expect(Number.parseFloat(BASE_TOKENS['target-min'] ?? '0')).toBeGreaterThanOrEqual(1.5)
  })
})
