import { z } from 'zod'

/**
 * The abilities a check can be based on.
 */
export const ABILITIES = ['MIGHT', 'AGILITY', 'INTELLECT', 'SPIRIT'] as const

/**
 * Schema for a skill check such as `AGILITY | ACROBATICS 14 | SLOW`.
 * Skill and tag names are free text so custom values are allowed; the ruleset module
 * supplies the known ones as suggestions.
 *
 * @argument ability The ability the check is based on.
 * @argument skill The skill applied to the check, if any.
 * @argument target The number to beat. When absent, the dungeon's default target number applies.
 * @argument tags Modifiers on the check, such as `SLOW`, `LOUD` or `HARMFUL`.
 */
export const CheckSchema = z.strictObject({
  ability: z.enum(ABILITIES),
  skill: z.string().min(1).optional(),
  target: z.int().min(1).optional(),
  tags: z.array(z.string().min(1)),
})

/**
 * A skill check, such as `AGILITY | ACROBATICS 14 | SLOW`.
 */
export type Check = z.infer<typeof CheckSchema>

/**
 * Formats a check as text, for example `AGILITY | ACROBATICS 14 | SLOW`.
 * Used by every view and export so a check always reads the same way.
 *
 * @param check The check to format.
 * @returns The check as a single line of text.
 */
export function formatCheck(check: Check): string {
  const base = check.skill === undefined ? check.ability : `${check.ability} | ${check.skill}`
  const target = check.target === undefined ? '' : ` ${check.target}`
  return [`${base}${target}`, ...check.tags].join(' | ')
}
