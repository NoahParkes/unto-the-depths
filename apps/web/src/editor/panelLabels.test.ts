import { FEATURE_KINDS, PART_KINDS, type Part } from '@utd/core'
import { describe, expect, it } from 'vitest'
import {
  EDITABLE_PART_KINDS,
  FEATURE_KIND_LABELS,
  PART_LABELS,
  describePart,
} from './panelLabels.ts'

describe('labels', () => {
  it('cover every kind of feature and part', () => {
    for (const kind of FEATURE_KINDS) expect(FEATURE_KIND_LABELS[kind]).not.toBe('')
    for (const kind of PART_KINDS) expect(PART_LABELS[kind]).not.toBe('')
  })

  it('offer every kind of part except checks for adding', () => {
    expect(EDITABLE_PART_KINDS).not.toContain('check')
    expect(EDITABLE_PART_KINDS).toHaveLength(PART_KINDS.length - 1)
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
    for (const [part, text] of cases) expect(describePart(part)).toBe(text)
  })

  it('names a check without describing it, and notes when a part has one attached', () => {
    expect(describePart({ id: 'p', kind: 'check', check: { ability: 'MIGHT', tags: [] } })).toBe(
      'Check',
    )
    expect(
      describePart({
        id: 'p',
        kind: 'disarm',
        text: 'Pick the lock.',
        check: { ability: 'AGILITY', tags: [] },
      }),
    ).toBe('Disarm: Pick the lock. (with a check)')
  })
})
