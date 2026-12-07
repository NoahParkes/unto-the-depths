import type { Check } from '@utd/core'

/**
 * Skill names offered as suggestions, taken from the printed adventures. A check can use any skill,
 * so these only help with typing.
 */
export const KNOWN_SKILLS = [
  'ACROBATICS',
  'ATHLETICS',
  'NATURE',
  'PERCEPTION',
  'STEALTH',
  'TINKERING',
] as const

/**
 * Check tags offered as suggestions, taken from the printed adventures. A check can use any tag.
 */
export const KNOWN_TAGS = ['COSTLY', 'DAUNTING', 'HARMFUL', 'LOUD', 'SLOW'] as const

/**
 * Creates a new check with the first ability, for the author to change.
 *
 * @returns A new check object on every call.
 */
export function newCheck(): Check {
  return { ability: 'MIGHT', tags: [] }
}

/**
 * Reads tags typed as a comma-separated list. Spaces around each tag are removed, and empty and
 * repeated tags are dropped.
 *
 * @param text The text typed.
 * @returns The tags.
 */
export function parseTagList(text: string): string[] {
  const tags = text
    .split(',')
    .map((tag) => tag.trim())
    .filter((tag) => tag !== '')
  return [...new Set(tags)]
}

/**
 * Writes tags as a comma-separated list for editing.
 *
 * @param tags The tags.
 * @returns The text.
 */
export function formatTagList(tags: readonly string[]): string {
  return tags.join(', ')
}

/**
 * Changes to make to a check. Fields that are left out stay as they are, and null removes an optional field.
 *
 * @argument ability The new ability.
 * @argument skill The new skill, which is trimmed. Null, or text that is empty after trimming, removes the skill.
 * @argument target The new target number. Null removes it, so the dungeon's default applies.
 * @argument tags The new list of tags, which replaces the old one.
 */
export interface CheckChange {
  readonly ability?: Check['ability'] | undefined
  readonly skill?: string | null | undefined
  readonly target?: number | null | undefined
  readonly tags?: readonly string[] | undefined
}

/**
 * Works out the skill after a change.
 *
 * @param change The requested skill: undefined to keep, null to remove, or text.
 * @param current The skill now.
 * @returns The new skill, or undefined for none.
 */
function resolveSkill(
  change: string | null | undefined,
  current: string | undefined,
): string | undefined {
  if (change === undefined) return current
  if (change === null) return undefined
  const trimmed = change.trim()
  return trimmed === '' ? undefined : trimmed
}

/**
 * Works out the target number after a change.
 *
 * @param change The requested target: undefined to keep, null to remove, or a number.
 * @param current The target now.
 * @returns The new target, or undefined for none.
 */
function resolveTarget(
  change: number | null | undefined,
  current: number | undefined,
): number | undefined {
  if (change === undefined) return current
  return change === null ? undefined : change
}

/**
 * Applies changes to a check.
 *
 * @param check The check to change. It is not modified.
 * @param change What to change.
 * @returns The new check, or the very same object when nothing ends up different.
 */
export function updateCheck(check: Check, change: CheckChange): Check {
  const ability = change.ability ?? check.ability
  const skill = resolveSkill(change.skill, check.skill)
  const target = resolveTarget(change.target, check.target)
  const tags = change.tags === undefined ? check.tags : [...change.tags]

  const unchanged =
    ability === check.ability &&
    skill === check.skill &&
    target === check.target &&
    tags.length === check.tags.length &&
    tags.every((tag, index) => tag === check.tags[index])
  if (unchanged) return check

  return {
    ability,
    ...(skill === undefined ? {} : { skill }),
    ...(target === undefined ? {} : { target }),
    tags: [...tags],
  }
}
