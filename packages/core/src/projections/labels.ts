import type { Direction } from '../grid'
import type { Feature } from '../schema/feature'

/**
 * The name of each direction as adventures print it. Typed as a Record so every direction is covered.
 */
export const DIRECTION_NAMES: Record<Direction, string> = {
  N: 'North',
  E: 'East',
  S: 'South',
  W: 'West',
}

/**
 * The label shown before a sign's description.
 */
export const SIGN_LABEL = 'Sign'

/**
 * Returns the label adventures print before a feature's description: Encounter, Room Trap or
 * Detail Trap. A plain detail has no label.
 *
 * @param feature The feature to label.
 * @returns The label, or undefined for a detail that is not trapped.
 */
export function featureLabel(feature: Feature): string | undefined {
  switch (feature.kind) {
    case 'encounter':
      return 'Encounter'
    case 'roomTrap':
      return 'Room Trap'
    case 'detail':
      return feature.trapped ? 'Detail Trap' : undefined
  }
}
