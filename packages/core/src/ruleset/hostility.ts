import type { Check } from '../schema/check'
import { MAX_HOSTILITY_TIER, MIN_HOSTILITY_TIER } from '../schema/dungeon'

/**
 * The default target number for checks at the lowest hostility tier.
 */
export const BASE_TARGET_NUMBER = 10

/**
 * How much the default target number rises with each hostility tier.
 */
export const TARGET_NUMBER_STEP = 2

/**
 * The hostility tier of introductory First Day dungeons.
 */
export const FIRST_DAY_TIER = 0

/**
 * Throws unless the value is a valid hostility tier.
 *
 * @param tier The value to check.
 * @throws {RangeError} If the tier is not an integer within the valid range.
 */
export function assertHostilityTier(tier: number): void {
  if (!Number.isInteger(tier) || tier < MIN_HOSTILITY_TIER || tier > MAX_HOSTILITY_TIER) {
    throw new RangeError(
      `Hostility tier must be an integer from ${MIN_HOSTILITY_TIER} to ${MAX_HOSTILITY_TIER}, received ${tier}`,
    )
  }
}

/**
 * Returns the default target number for checks in a dungeon of the given hostility tier.
 *
 * @param tier The hostility tier, an integer from 0 to 5.
 * @returns The target number: 10 at tier 0, rising by 2 per tier to 20 at tier 5.
 * @throws {RangeError} If the tier is not an integer within the valid range.
 */
export function targetNumberForTier(tier: number): number {
  assertHostilityTier(tier)
  return BASE_TARGET_NUMBER + tier * TARGET_NUMBER_STEP
}

/**
 * Returns whether a hostility tier is the special First Day tier for introductory adventures.
 *
 * @param tier The hostility tier to test.
 * @returns True if the tier is the First Day tier.
 */
export function isFirstDay(tier: number): boolean {
  return tier === FIRST_DAY_TIER
}

/**
 * Returns the number a check must beat: its own target if it has one, otherwise the dungeon default.
 *
 * @param check The check to resolve.
 * @param tier The hostility tier of the dungeon the check appears in.
 * @returns The target number that applies to the check.
 * @throws {RangeError} If the check has no target of its own and the tier is invalid.
 */
export function resolveCheckTarget(check: Check, tier: number): number {
  return check.target ?? targetNumberForTier(tier)
}
