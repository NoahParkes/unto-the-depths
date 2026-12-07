import type { Feature, Id } from '@utd/core'

/**
 * Works out where a feature must go to swap places with its neighbour of the same kind. Features are
 * shown in an order set by the rules, which puts encounters first, then room traps, then details,
 * so a feature can only change places with another of its own kind.
 *
 * @param features The room's features in stored order.
 * @param featureId The feature to move.
 * @param delta -1 to move it up, or 1 to move it down.
 * @returns The stored position to give {@link moveFeature}, or undefined if the feature does not
 * exist or has no neighbour of its kind in that direction.
 */
export function featureMoveTarget(
  features: readonly Feature[],
  featureId: Id,
  delta: -1 | 1,
): number | undefined {
  const feature = features.find((candidate) => candidate.id === featureId)
  if (feature === undefined) return undefined
  const sameKind = features.filter((candidate) => candidate.kind === feature.kind)
  const position = sameKind.findIndex((candidate) => candidate.id === featureId)
  const neighbour = sameKind[position + delta]
  return neighbour === undefined ? undefined : features.indexOf(neighbour)
}

/**
 * Works out where a part must go to move one place up or down in its feature.
 *
 * @param count How many parts the feature has.
 * @param index The part's current position.
 * @param delta -1 to move it up, or 1 to move it down.
 * @returns The new position, or undefined if the part is already at that end.
 */
export function partMoveTarget(count: number, index: number, delta: -1 | 1): number | undefined {
  const target = index + delta
  return target < 0 || target >= count ? undefined : target
}
