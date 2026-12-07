import { FEATURE_KINDS, PART_KINDS, type Part } from '@utd/core'
import { describe, expect, it } from 'vitest'
import { FEATURE_KIND_LABELS, PART_LABELS, describeCheck, describePart } from './panelLabels.ts'

describe('labels', () => {
  it('cover every kind of feature and part', () => {
    for (const kind of FEATURE_KINDS) expect(FEATURE_KIND_LABELS[kind]).not.toBe('')
    for (const kind of PART_KINDS) expect(PART_LABELS[kind]).not.toBe('')
  })
})

describe('describeCheck', () => {
  it('uses the check own target, or the default for the tier', () => {
    expect(describeCheck({ ability: 'MIGHT', tags: [] }, 0)).toBe('MIGHT 10')
    expect(describeCheck({ ability: 'MIGHT', tags: [] }, 3)).toBe('MIGHT 16')
    expect(
      describeCheck({ ability: 'AGILITY', skill: 'ACROBATICS', target: 14, tags: ['SLOW'] }, 0),
    ).toBe('AGILITY | ACROBATICS 14 | SLOW')
  })
})

describe('describePart', () => {
  it('writes each kind of part as a line', () => {
    const cases: [Part, string][] = [
      [{ id: 'p', kind: 'note', text: 'Careful here.' }, 'Careful here.'],
      [{ id: 'p', kind: 'trigger', text: 'Touching the door.' }, 'Trigger: Touching the door.'],
      [{ id: 'p', kind: 'effect', text: 'A bolt flies.' }, 'Effect: A bolt flies.'],
      [{ id: 'p', kind: 'disarm', text: 'Cut the string.' }, 'Disarm: Cut the string.'],
      [{ id: 'p', kind: 'item', name: '' }, 'Unnamed item'],
      [
        { id: 'p', kind: 'item', name: 'Gold ring', text: 'd6', value: 3 },
        'Gold ring (d6), value 3',
      ],
      [{ id: 'p', kind: 'item', name: 'Rope', text: '' }, 'Rope'],
    ]
    for (const [part, text] of cases) expect(describePart(part, 1)).toBe(text)
  })

  it('writes a check part with the number it uses, and any description', () => {
    expect(describePart({ id: 'p', kind: 'check', check: { ability: 'MIGHT', tags: [] } }, 1)).toBe(
      'Check: MIGHT 12',
    )
    expect(
      describePart(
        {
          id: 'p',
          kind: 'check',
          check: { ability: 'AGILITY', skill: 'ACROBATICS', target: 14, tags: ['SLOW'] },
          text: 'Cross the planks.',
        },
        1,
      ),
    ).toBe('Check: AGILITY | ACROBATICS 14 | SLOW - Cross the planks.')
  })

  it('shows a check attached to a trigger, effect or disarm', () => {
    expect(
      describePart(
        {
          id: 'p',
          kind: 'disarm',
          text: 'Pick the lock.',
          check: { ability: 'AGILITY', tags: ['SLOW'] },
        },
        0,
      ),
    ).toBe('Disarm: Pick the lock. (Check: AGILITY 10 | SLOW)')
  })
})
