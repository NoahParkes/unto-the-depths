import { describe, expect, it } from 'vitest'
import { CheckSchema, formatCheck } from './check'

describe('CheckSchema', () => {
  it('accepts a full check and a minimal one', () => {
    const full = { ability: 'AGILITY', skill: 'ACROBATICS', target: 14, tags: ['SLOW'] }
    expect(CheckSchema.safeParse(full).success).toBe(true)
    expect(CheckSchema.safeParse({ ability: 'MIGHT', tags: [] }).success).toBe(true)
  })

  it('rejects unknown abilities, non-positive or fractional targets and empty names', () => {
    expect(CheckSchema.safeParse({ ability: 'LUCK', tags: [] }).success).toBe(false)
    expect(CheckSchema.safeParse({ ability: 'MIGHT', target: 0, tags: [] }).success).toBe(false)
    expect(CheckSchema.safeParse({ ability: 'MIGHT', target: 12.5, tags: [] }).success).toBe(false)
    expect(CheckSchema.safeParse({ ability: 'MIGHT', skill: '', tags: [] }).success).toBe(false)
    expect(CheckSchema.safeParse({ ability: 'MIGHT', tags: [''] }).success).toBe(false)
  })
})

describe('formatCheck', () => {
  it('formats ability, skill, target and tags in order', () => {
    expect(
      formatCheck({ ability: 'AGILITY', skill: 'ACROBATICS', target: 14, tags: ['SLOW', 'LOUD'] }),
    ).toBe('AGILITY | ACROBATICS 14 | SLOW | LOUD')
  })

  it('leaves out the parts that are absent', () => {
    expect(formatCheck({ ability: 'MIGHT', tags: [] })).toBe('MIGHT')
    expect(formatCheck({ ability: 'SPIRIT', skill: 'NATURE', tags: [] })).toBe('SPIRIT | NATURE')
    expect(formatCheck({ ability: 'MIGHT', target: 16, tags: ['DAUNTING'] })).toBe(
      'MIGHT 16 | DAUNTING',
    )
  })
})
