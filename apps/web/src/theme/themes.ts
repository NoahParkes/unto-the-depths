import { COLOR_ROLES, PALETTE, type ColorRole } from './tokens.ts'

/**
 * The themes the app offers.
 */
export const THEME_IDS = ['gothic', 'high-contrast'] as const

/**
 * A theme's identifier, which is also the value of the `data-theme` attribute.
 */
export type ThemeId = (typeof THEME_IDS)[number]

/**
 * The theme used until the person chooses another.
 */
export const DEFAULT_THEME_ID: ThemeId = 'gothic'

/**
 * A complete set of colours for the interface.
 *
 * @argument id The theme's identifier.
 * @argument label The name shown in the theme picker.
 * @argument colorScheme Whether the theme is dark or light, which tells the browser how to draw built-in controls.
 * @argument colors A colour for every role.
 */
export interface Theme {
  readonly id: ThemeId
  readonly label: string
  readonly colorScheme: 'dark' | 'light'
  readonly colors: Readonly<Record<ColorRole, string>>
}

/**
 * The default look: a dark, weathered palette of ink, bone and dried blood.
 */
const GOTHIC: Theme = {
  id: 'gothic',
  label: 'Gothic',
  colorScheme: 'dark',
  colors: {
    surface: PALETTE.ink800,
    surfaceRaised: PALETTE.ink700,
    surfaceSunken: PALETTE.ink900,
    text: PALETTE.bone200,
    textMuted: PALETTE.bone400,
    textOnAccent: PALETTE.bone100,
    accent: PALETTE.blood700,
    accentText: PALETTE.blood300,
    border: PALETTE.stone500,
    borderStrong: PALETTE.bone400,
    divider: PALETTE.ink650,
    focus: PALETTE.gold300,
    danger: PALETTE.coral300,
    warning: PALETTE.gold300,
    success: PALETTE.moss300,
    trap: PALETTE.amber300,
    encounter: PALETTE.blood300,
    sign: PALETTE.verdigris300,
    dark: PALETTE.slate300,
  },
}

/**
 * The minimalist look: pure black and white with saturated colours, for the greatest legibility.
 */
const HIGH_CONTRAST: Theme = {
  id: 'high-contrast',
  label: 'High contrast',
  colorScheme: 'dark',
  colors: {
    surface: PALETTE.black,
    surfaceRaised: PALETTE.hcRaised,
    surfaceSunken: PALETTE.black,
    text: PALETTE.white,
    textMuted: PALETTE.grey300,
    textOnAccent: PALETTE.black,
    accent: PALETTE.yellow,
    accentText: PALETTE.yellow,
    border: PALETTE.grey250,
    borderStrong: PALETTE.white,
    divider: PALETTE.grey250,
    focus: PALETTE.cyan,
    danger: PALETTE.red,
    warning: PALETTE.yellow,
    success: PALETTE.green,
    trap: PALETTE.orange,
    encounter: PALETTE.red,
    sign: PALETTE.mint,
    dark: PALETTE.periwinkle,
  },
}

/**
 * Every theme, in the order they are offered.
 */
export const THEMES: readonly Theme[] = [GOTHIC, HIGH_CONTRAST]

/**
 * Looks up a theme.
 *
 * @param id The theme's identifier.
 * @returns The theme.
 * @throws {RangeError} If there is no theme with that identifier.
 */
export function getTheme(id: ThemeId): Theme {
  const theme = THEMES.find((candidate) => candidate.id === id)
  if (theme === undefined) throw new RangeError(`Unknown theme '${id}'`)
  return theme
}

/**
 * The roles every theme must give a colour, so the type of {@link Theme} and the role list agree.
 */
export const THEME_ROLES: readonly ColorRole[] = COLOR_ROLES
