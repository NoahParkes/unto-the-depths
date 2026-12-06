/**
 * The raw colours every theme is built from. Nothing outside the theme definitions uses these
 * directly: components use the semantic roles, so a colour can change in one place.
 */
export const PALETTE = {
  black: '#000000',
  white: '#ffffff',
  ink900: '#0d0b0a',
  ink800: '#14110f',
  ink700: '#1f1a17',
  ink650: '#3a322b',
  stone500: '#8a7d6c',
  bone400: '#b5a995',
  bone200: '#e8dfcf',
  bone100: '#f3ead8',
  blood700: '#7a1f24',
  blood300: '#e0716b',
  coral300: '#ff7a70',
  gold300: '#f2c14e',
  amber300: '#e8a33d',
  verdigris300: '#5fc4b0',
  moss300: '#7bc47f',
  slate300: '#9aa8c7',
  hcRaised: '#121212',
  grey300: '#d0d0d0',
  grey250: '#c0c0c0',
  yellow: '#ffd400',
  cyan: '#00e5ff',
  red: '#ff7f7f',
  orange: '#ffb000',
  mint: '#5dffd9',
  green: '#66ff99',
  periwinkle: '#b0c4ff',
} as const

/**
 * The meanings colours carry in the interface. Every theme gives each role a colour, and components
 * only ever refer to roles.
 *
 * - `surface`, `surfaceRaised`, `surfaceSunken`: backgrounds, from the page to panels to wells.
 * - `text`, `textMuted`: body and secondary text. `textOnAccent` sits on `accent`.
 * - `accent`: the fill of primary buttons. `accentText`: accent-coloured text and icons.
 * - `border`, `borderStrong`: the edges of controls. `divider`: a purely decorative rule.
 * - `focus`: the keyboard focus ring.
 * - `danger`, `warning`, `success`: status colours, always paired with an icon or word.
 * - `trap`, `encounter`, `sign`, `dark`: the game markers on the map and in room lists.
 */
export const COLOR_ROLES = [
  'surface',
  'surfaceRaised',
  'surfaceSunken',
  'text',
  'textMuted',
  'textOnAccent',
  'accent',
  'accentText',
  'border',
  'borderStrong',
  'divider',
  'focus',
  'danger',
  'warning',
  'success',
  'trap',
  'encounter',
  'sign',
  'dark',
] as const

/**
 * A colour role.
 */
export type ColorRole = (typeof COLOR_ROLES)[number]

/**
 * The roles that are purely decoration, so no contrast requirement applies to them.
 */
export const DECORATIVE_ROLES = ['divider'] as const satisfies readonly ColorRole[]

/**
 * The tokens that do not change between themes: spacing, type, borders and focus. Names have no
 * leading dashes, and become CSS custom properties with a `--` prefix.
 */
export const BASE_TOKENS: Readonly<Record<string, string>> = {
  'space-1': '0.25rem',
  'space-2': '0.5rem',
  'space-3': '0.75rem',
  'space-4': '1rem',
  'space-5': '1.5rem',
  'space-6': '2rem',
  'space-7': '3rem',
  'space-8': '4rem',
  'font-body': "system-ui, -apple-system, 'Segoe UI', sans-serif",
  'font-display': "Georgia, 'Times New Roman', serif",
  'font-size-small': '0.875rem',
  'font-size-body': '1rem',
  'font-size-large': '1.25rem',
  'font-size-heading-2': '1.5rem',
  'font-size-heading-1': '2rem',
  'line-height-body': '1.6',
  'line-height-heading': '1.2',
  'border-width': '1px',
  'border-width-strong': '2px',
  radius: '0',
  'focus-width': '3px',
  'focus-offset': '2px',
  'target-min': '2.75rem',
}

/**
 * What a token name must look like: lowercase words joined by single dashes.
 */
export const TOKEN_NAME_PATTERN = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/
