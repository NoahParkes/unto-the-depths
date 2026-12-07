import {
  buildDungeonViews,
  formatRoomHeading,
  isFeatureEntry,
  isFirstDay,
  targetNumberForTier,
  type Dungeon,
  type RoomEntry,
} from '@utd/core'
import { formatCreatures } from '../editor/creatureEdits.ts'
import { describePart } from '../editor/panelLabels.ts'
import { UNTITLED_ROOM } from '../editor/roomDescriptions.ts'
import { UNTITLED_DUNGEON } from '../library/labels.ts'

/**
 * How each kind of sign hint is written.
 */
const HINT_NAMES = { encounter: 'encounter', roomTrap: 'room trap' } as const

/**
 * Collapses text onto one line, for places such as headings where a line break would break the
 * document.
 *
 * @param text The text.
 * @returns The text with every run of whitespace turned into one space, and trimmed.
 */
function oneLine(text: string): string {
  return text.replace(/\s+/g, ' ').trim()
}

/**
 * Writes one lettered entry of a room: a feature or a sign, and the parts under a feature.
 *
 * @param entry The entry.
 * @param tier The dungeon's hostility tier, which decides the target of checks that have none.
 * @returns The lines, with no blank lines inside them.
 */
function entryLines(entry: RoomEntry, tier: number): string[] {
  if (!isFeatureEntry(entry)) {
    const text = oneLine(entry.sign.text)
    const hints =
      entry.sign.hints.length === 0
        ? ''
        : ` Hints: ${entry.sign.hints.map((hint) => HINT_NAMES[hint]).join(', ')}.`
    return [
      `**${entry.letter}. ${entry.label}: ${entry.directionName}.**${text === '' ? '' : ` ${text}`} Leads to room ${entry.leadsTo}.${hints}`,
    ]
  }

  const feature = entry.feature
  const title = oneLine(feature.title)
  const extras: string[] = []
  if (feature.kind === 'roomTrap') extras.push(`Hidden ${feature.hidden}.`)
  if (feature.kind === 'encounter' && feature.creatures.length > 0) {
    extras.push(`Creatures: ${formatCreatures(feature.creatures)}.`)
  }
  const body = [oneLine(feature.text), ...extras].filter((part) => part !== '').join(' ')
  const label = entry.label === undefined ? '' : ` ${entry.label}:`
  return [
    `**${entry.letter}.${label}**${title === '' ? '' : ` _${title}._`}${body === '' ? '' : ` ${body}`}`,
    ...feature.parts.map((part) => `- ${oneLine(describePart(part, tier))}`),
  ]
}

/**
 * Writes a dungeon as Markdown: its title, hostility, overview and special rules, and then every
 * room in number order with its lettered features and signs, in the same words and order as the
 * reader view. Signs the author left empty are not written, as in the printed adventures.
 *
 * @param dungeon The dungeon to write.
 * @returns The Markdown text, ending with one line break.
 */
export function dungeonToMarkdown(dungeon: Dungeon): string {
  const tier = dungeon.hostilityTier
  const title = oneLine(dungeon.title)
  const lines: string[] = [
    `# ${title === '' ? UNTITLED_DUNGEON : title}`,
    '',
    `_Hostility tier ${tier}${isFirstDay(tier) ? ' (First Day)' : ''}: default target number ${targetNumberForTier(tier)}._`,
    '',
  ]

  const { premise, adapting, specialRules } = dungeon.overview
  if (premise.trim() !== '') lines.push(premise.trim(), '')
  if (adapting.trim() !== '') lines.push('## Adapting this dungeon', '', adapting.trim(), '')
  if (specialRules.length > 0) {
    lines.push('## Special rules', '')
    for (const rule of specialRules) {
      const ruleTitle = oneLine(rule.title)
      lines.push(`**${ruleTitle === '' ? 'Untitled rule' : ruleTitle}.** ${oneLine(rule.text)}`, '')
    }
  }

  lines.push('## Rooms', '')
  for (const view of buildDungeonViews(dungeon, { hideBlankSigns: true })) {
    const roomTitle = oneLine(view.title)
    lines.push(
      `### ${formatRoomHeading({ number: view.number, title: roomTitle === '' ? UNTITLED_ROOM : roomTitle, flags: view.flags })}`,
      '',
    )
    if (view.description.trim() !== '') lines.push(view.description.trim(), '')
    for (const entry of view.entries) lines.push(...entryLines(entry, tier), '')
  }

  return `${lines
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trimEnd()}\n`
}
