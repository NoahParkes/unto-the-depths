import { PART_KINDS, type FeatureKind, type Part, type PartKind } from '@utd/core'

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
 * The kinds of part that can be added from the panel. Checks cannot be edited yet, so they are not
 * offered, though existing ones are kept and shown.
 */
export const EDITABLE_PART_KINDS: readonly PartKind[] = PART_KINDS.filter(
  (kind) => kind !== 'check',
)

/**
 * Writes a part as one line of text for the reader view.
 *
 * @param part The part.
 * @returns The line, such as `Trigger: A fool who tampers with the door.`
 */
export function describePart(part: Part): string {
  switch (part.kind) {
    case 'note':
      return part.text
    case 'check':
      return 'Check'
    case 'trigger':
    case 'effect':
    case 'disarm':
      return `${PART_LABELS[part.kind]}: ${part.text}${part.check === undefined ? '' : ' (with a check)'}`
    case 'item': {
      const name = part.name.trim() === '' ? 'Unnamed item' : part.name
      const details = part.text === undefined || part.text === '' ? '' : ` (${part.text})`
      const value = part.value === undefined ? '' : `, value ${part.value}`
      return `${name}${details}${value}`
    }
  }
}
