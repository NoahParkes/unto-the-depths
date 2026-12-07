import { MAX_HOSTILITY_TIER, MIN_HOSTILITY_TIER, isFirstDay, targetNumberForTier } from '@utd/core'

/**
 * One choice in the hostility tier selector.
 *
 * @argument tier The tier.
 * @argument label The words for the choice, which include the default target number so it is never a surprise.
 */
export interface HostilityOption {
  readonly tier: number
  readonly label: string
}

/**
 * Every hostility tier that can be chosen, lowest first.
 */
export const HOSTILITY_OPTIONS: readonly HostilityOption[] = Array.from(
  { length: MAX_HOSTILITY_TIER - MIN_HOSTILITY_TIER + 1 },
  (_, offset): HostilityOption => {
    const tier = MIN_HOSTILITY_TIER + offset
    const name = isFirstDay(tier) ? `Tier ${tier} (First Day)` : `Tier ${tier}`
    return { tier, label: `${name}: default target number ${targetNumberForTier(tier)}` }
  },
)
