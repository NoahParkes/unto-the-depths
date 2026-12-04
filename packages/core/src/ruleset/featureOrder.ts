import type { Feature, FeatureKind } from '../schema/feature'

/**
 * Where each kind of feature appears in a room's list: encounters first, then room traps, then
 * details. Signs are not features and always come after all of them. Typed as a Record so that
 * adding a new kind of feature requires an entry here.
 */
export const FEATURE_DISPLAY_RANK: Record<FeatureKind, number> = {
  encounter: 0,
  roomTrap: 1,
  detail: 2,
}

/**
 * Sorts features into the order the rules list them in. Features of the same kind keep their stored
 * order, which is how the author orders the details from most prominent to most obscure.
 *
 * @param features The features in stored order. They are not modified.
 * @returns A new list in display order.
 */
export function sortFeaturesForDisplay(features: readonly Feature[]): Feature[] {
  return [...features].sort((a, b) => FEATURE_DISPLAY_RANK[a.kind] - FEATURE_DISPLAY_RANK[b.kind])
}
