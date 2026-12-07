import {
  addRoomInDirection,
  createDungeon,
  createEchoingCisternFixture,
  createSequentialIdGenerator,
  getEntranceId,
} from '@utd/core'
import { describe, expect, it } from 'vitest'
import { dungeonToMarkdown } from './markdown.ts'

describe('dungeonToMarkdown', () => {
  const markdown = dungeonToMarkdown(createEchoingCisternFixture())

  it('starts with the title and says how hostile the dungeon is', () => {
    expect(markdown.startsWith('# Echoing Cistern\n')).toBe(true)
    expect(markdown).toContain('_Hostility tier 0 (First Day): default target number 10._')
  })

  it('writes the overview and special rules', () => {
    expect(markdown).toContain('## Adapting this dungeon')
    expect(markdown).toContain('## Special rules')
    expect(markdown).toContain('**The Rats Guide It.**')
  })

  it('heads each room like the printed adventures, with its flags', () => {
    expect(markdown).toContain('### 1. Slimy Crossroads (D,T)')
    expect(markdown).toContain('### 12. Echoing Cistern (E)')
  })

  it('writes features with their parts, and checks with the number they use', () => {
    expect(markdown).toContain('**A. Room Trap:** _Well of Filth._')
    expect(markdown).toContain('Hidden 2.')
    expect(markdown).toContain(
      '- Trigger: A random commoner is dragged under the slime. (Check: MIGHT | ATHLETICS 10)',
    )
  })

  it('writes encounter creatures with their counts', () => {
    expect(markdown).toContain('Creatures: Tainted Siren, 2 × Whiptail Rat, 2 × Rat Swarm.')
  })

  it('writes signs after features, clockwise from north, with where they lead', () => {
    expect(markdown).toContain('**D. Sign: North.**')
    expect(markdown).toContain('Leads to room 5.')
  })

  it('leaves out signs the author has not written, and never has runs of blank lines', () => {
    const context = { newId: createSequentialIdGenerator('x') }
    const start = createDungeon(context, { title: 'Two Rooms' })
    const { dungeon } = addRoomInDirection(context, start, getEntranceId(start), 'E')

    const text = dungeonToMarkdown(dungeon)

    expect(text).not.toContain('Sign:')
    expect(text).toContain('### 1. Untitled room')
    expect(text).not.toMatch(/\n{3,}/)
    expect(markdown).not.toMatch(/\n{3,}/)
    expect(markdown.endsWith('\n')).toBe(true)
    expect(markdown.endsWith('\n\n')).toBe(false)
  })

  it('keeps headings on one line, whatever the title holds', () => {
    const context = { newId: createSequentialIdGenerator('x') }
    const dungeon = createDungeon(context, { title: 'Line one\nLine two' })
    expect(dungeonToMarkdown(dungeon).split('\n')[0]).toBe('# Line one Line two')
  })
})
