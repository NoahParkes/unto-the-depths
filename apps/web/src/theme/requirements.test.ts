import { describe, expect, it } from 'vitest'
import { CONTRAST_REQUIREMENTS, findContrastFailures } from './requirements'
import { getTheme } from './themes'
import { COLOR_ROLES, DECORATIVE_ROLES } from './tokens'

describe('CONTRAST_REQUIREMENTS', () => {
  it('mention every role that is not purely decorative, so a new role cannot slip through', () => {
    const mentioned = new Set(
      CONTRAST_REQUIREMENTS.flatMap((requirement) => [
        requirement.foreground,
        requirement.background,
      ]),
    )
    const decorative: readonly string[] = DECORATIVE_ROLES
    for (const role of COLOR_ROLES) {
      if (!decorative.includes(role)) expect(mentioned.has(role)).toBe(true)
    }
  })
})

describe('findContrastFailures', () => {
  it('reports each pair that falls short, with its ratio and what it needed', () => {
    const gothic = getTheme('gothic')
    const unreadable = {
      ...gothic,
      colors: { ...gothic.colors, text: gothic.colors.surface },
    }

    const failures = findContrastFailures(unreadable)

    expect(failures).toContain('gothic: text on surface is 1.00:1, needs 4.5:1')
    expect(failures.length).toBeGreaterThanOrEqual(3)
  })
})
