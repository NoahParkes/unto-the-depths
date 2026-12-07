import {
  formatCheck,
  resolveCheckTarget,
  type Check,
  type FeatureKind,
  type Part,
  type PartKind,
} from '@utd/core'

/**
 * The name of each kind of feature, as used on buttons.
 */
export const FEATURE_KIND_LABELS: Readonly<Record<FeatureKind, string>> = {
  encounter: 'Encounter',
  roomTrap: 'Room trap',
  detail: 'Detail',
}

/**
 * The name of each kind of part.
 */
export const PART_LABELS: Readonly<Record<PartKind, string>> = {
  note: 'Note',
  check: 'Check',
  trigger: 'Trigger',
  effect: 'Effect',
  disarm: 'Disarm',
  item: 'Item',
}

/**
 * Writes a check with the number it really uses: its own target, or the dungeon's default.
 *
 * @param check The check.
 * @param tier The hostility tier of the dungeon.
 * @returns The check as text, such as `AGILITY | ACROBATICS 14 | SLOW`.
 */
export function describeCheck(check: Check, tier: number): string {
  return formatCheck({ ...check, target: resolveCheckTarget(check, tier) })
}

/**
 * Writes a part as one line of text for the reader view.
 *
 * @param part The part.
 * @param tier The hostility tier of the dungeon, which decides the target of checks that have none.
 * @returns The line, such as `Trigger: A fool who tampers with the door.`
 */
export function describePart(part: Part, tier: number): string {
  switch (part.kind) {
    case 'note':
      return part.text
    case 'check': {
      const description = part.text === undefined || part.text === '' ? '' : ` - ${part.text}`
      return `Check: ${describeCheck(part.check, tier)}${description}`
    }
    case 'trigger':
    case 'effect':
    case 'disarm': {
      const check = part.check === undefined ? '' : ` (Check: ${describeCheck(part.check, tier)})`
      return `${PART_LABELS[part.kind]}: ${part.text}${check}`
    }
    case 'item': {
      const name = part.name.trim() === '' ? 'Unnamed item' : part.name
      const details = part.text === undefined || part.text === '' ? '' : ` (${part.text})`
      const value = part.value === undefined ? '' : `, value ${part.value}`
      return `${name}${details}${value}`
    }
  }
}
