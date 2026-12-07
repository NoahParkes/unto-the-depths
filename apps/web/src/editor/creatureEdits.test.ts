import type { CreatureRef } from '@utd/core'
import { describe, expect, it } from 'vitest'
import {
  addCreature,
  formatCreatures,
  removeCreature,
  renameCreature,
  setCreatureCount,
} from './creatureEdits.ts'

const crocodile: CreatureRef = { name: 'Sickly Crocodile', count: 2, creatureId: 'c-1' }
const siren: CreatureRef = { name: 'Tainted Siren' }

describe('addCreature', () => {
  it('adds a trimmed name to the end, and refuses an empty one', () => {
    expect(addCreature([crocodile], '  Rat ')).toEqual([crocodile, { name: 'Rat' }])
    expect(addCreature([], '')).toBeUndefined()
    expect(addCreature([], '   ')).toBeUndefined()
  })
})

describe('renameCreature', () => {
  it('renames while keeping the count and the linked statblock', () => {
    expect(renameCreature([crocodile, siren], 0, ' Croc ')).toEqual([
      { name: 'Croc', count: 2, creatureId: 'c-1' },
      siren,
    ])
  })

  it('gives the same list for the same name, and nothing for an empty name or a missing creature', () => {
    const list = [crocodile]
    expect(renameCreature(list, 0, 'Sickly Crocodile')).toBe(list)
    expect(renameCreature(list, 0, ' ')).toBeUndefined()
    expect(renameCreature(list, 3, 'x')).toBeUndefined()
  })
})

describe('setCreatureCount', () => {
  it('sets and clears the count, keeping the rest', () => {
    expect(setCreatureCount([siren], 0, 3)).toEqual([{ name: 'Tainted Siren', count: 3 }])
    const cleared = setCreatureCount([crocodile], 0, undefined)
    expect(cleared).toEqual([{ name: 'Sickly Crocodile', creatureId: 'c-1' }])
    expect(cleared?.[0] && 'count' in cleared[0]).toBe(false)
  })

  it('gives the same list for the same count, and nothing for an invalid count or a missing creature', () => {
    const list = [crocodile]
    expect(setCreatureCount(list, 0, 2)).toBe(list)
    for (const count of [0, -1, 1.5]) expect(setCreatureCount(list, 0, count)).toBeUndefined()
    expect(setCreatureCount(list, 5, 1)).toBeUndefined()
  })
})

describe('removeCreature', () => {
  it('removes one creature, or nothing if it is missing', () => {
    expect(removeCreature([crocodile, siren], 0)).toEqual([siren])
    expect(removeCreature([crocodile], 4)).toBeUndefined()
  })
})

describe('formatCreatures', () => {
  it('writes counts above one, and leaves single creatures as their names', () => {
    expect(formatCreatures([crocodile, siren])).toBe('2 × Sickly Crocodile, Tainted Siren')
    expect(formatCreatures([{ name: 'Rat', count: 1 }])).toBe('Rat')
    expect(formatCreatures([])).toBe('')
  })
})
