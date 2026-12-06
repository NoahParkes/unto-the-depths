import { contrastRatio } from './contrast'
import type { Theme, ThemeId } from './themes'
import type { ColorRole } from './tokens'

/**
 * What a pair of colours is used for, which decides how much contrast it needs: text must be
 * readable, and graphics such as borders and focus rings only need to be distinguishable.
 */
export type ContrastKind = 'text' | 'graphic'

/**
 * A pair of roles that appear together and must contrast enough.
 *
 * @argument foreground The role drawn on top.
 * @argument background The role drawn behind it.
 * @argument kind What the foreground is used for.
 */
export interface ContrastRequirement {
  readonly foreground: ColorRole
  readonly background: ColorRole
  readonly kind: ContrastKind
}

/**
 * The three surfaces that other roles are drawn on.
 */
const SURFACES = ['surface', 'surfaceRaised', 'surfaceSunken'] as const

/**
 * The roles drawn as text on any surface.
 */
const TEXT_ROLES = [
  'text',
  'textMuted',
  'accentText',
  'danger',
  'warning',
  'success',
  'trap',
  'encounter',
  'sign',
  'dark',
] as const

/**
 * The roles drawn as lines and outlines on any surface.
 */
const GRAPHIC_ROLES = ['border', 'borderStrong', 'focus'] as const

/**
 * Every pair of roles that must have enough contrast, in every theme.
 */
export const CONTRAST_REQUIREMENTS: readonly ContrastRequirement[] = [
  ...SURFACES.flatMap((background) =>
    TEXT_ROLES.map((foreground): ContrastRequirement => ({ foreground, background, kind: 'text' })),
  ),
  { foreground: 'textOnAccent', background: 'accent', kind: 'text' },
  ...SURFACES.flatMap((background) =>
    GRAPHIC_ROLES.map((foreground): ContrastRequirement => ({
      foreground,
      background,
      kind: 'graphic',
    })),
  ),
]

/**
 * The lowest contrast ratio each theme accepts. The gothic theme meets the WCAG AA levels, 4.5 for
 * text and 3 for graphics, and the high-contrast theme meets the stricter AAA level for text, 7,
 * with 4.5 for graphics.
 */
export const CONTRAST_MINIMUMS: Readonly<Record<ThemeId, Readonly<Record<ContrastKind, number>>>> =
  {
    gothic: { text: 4.5, graphic: 3 },
    'high-contrast': { text: 7, graphic: 4.5 },
  }

/**
 * Checks a theme against the contrast requirements.
 *
 * @param theme The theme to check.
 * @param requirements The pairs to check. Defaults to {@link CONTRAST_REQUIREMENTS}.
 * @param minimums The lowest accepted ratios. Defaults to {@link CONTRAST_MINIMUMS}.
 * @returns A description of each pair that falls short, or an empty list when the theme passes.
 */
export function findContrastFailures(
  theme: Theme,
  requirements: readonly ContrastRequirement[] = CONTRAST_REQUIREMENTS,
  minimums: Readonly<Record<ThemeId, Readonly<Record<ContrastKind, number>>>> = CONTRAST_MINIMUMS,
): string[] {
  const failures: string[] = []
  for (const { foreground, background, kind } of requirements) {
    const minimum = minimums[theme.id][kind]
    const ratio = contrastRatio(theme.colors[foreground], theme.colors[background])
    if (ratio < minimum) {
      failures.push(
        `${theme.id}: ${foreground} on ${background} is ${ratio.toFixed(2)}:1, needs ${minimum}:1`,
      )
    }
  }
  return failures
}
