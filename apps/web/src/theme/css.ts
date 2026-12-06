import type { Theme } from './themes'
import { BASE_TOKENS, COLOR_ROLES, type ColorRole } from './tokens.ts'

/**
 * The system colours used for every role when the browser is in forced-colours mode, such as
 * Windows high contrast. There the person's own colours replace ours, so roles map onto those, and
 * meaning has to come from labels, icons and shapes.
 */
export const FORCED_COLOR_KEYWORDS: Readonly<Record<ColorRole, string>> = {
  surface: 'Canvas',
  surfaceRaised: 'Canvas',
  surfaceSunken: 'Canvas',
  text: 'CanvasText',
  textMuted: 'CanvasText',
  textOnAccent: 'ButtonText',
  accent: 'ButtonFace',
  accentText: 'LinkText',
  border: 'CanvasText',
  borderStrong: 'CanvasText',
  divider: 'GrayText',
  focus: 'Highlight',
  danger: 'CanvasText',
  warning: 'CanvasText',
  success: 'CanvasText',
  trap: 'CanvasText',
  encounter: 'CanvasText',
  sign: 'CanvasText',
  dark: 'GrayText',
}

/**
 * Converts camelCase text to kebab-case.
 *
 * @param text The text to convert, such as `surfaceRaised`.
 * @returns The converted text, such as `surface-raised`.
 */
function toKebabCase(text: string): string {
  return text.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)
}

/**
 * Works out the name of the CSS custom property that holds a colour role.
 *
 * @param role The colour role.
 * @returns The property name, such as `--color-surface-raised`.
 */
export function cssVariableName(role: ColorRole): string {
  return `--color-${toKebabCase(role)}`
}

/**
 * Writes one CSS declaration on its own line.
 *
 * @param name The property name.
 * @param value The value.
 * @param indent How many spaces to indent by.
 * @returns The declaration, such as `  --color-text: #fff;`.
 */
function declaration(name: string, value: string, indent = 2): string {
  return `${' '.repeat(indent)}${name}: ${value};`
}

/**
 * Writes the tokens that are the same in every theme as one CSS rule on the root element.
 *
 * @param tokens The tokens to write. Defaults to {@link BASE_TOKENS}.
 * @returns The CSS text.
 */
export function baseTokensToCss(tokens: Readonly<Record<string, string>> = BASE_TOKENS): string {
  const lines = Object.entries(tokens).map(([name, value]) => declaration(`--${name}`, value))
  return [':root {', ...lines, '}'].join('\n')
}

/**
 * Writes a theme as one CSS rule that applies when the root element carries its identifier.
 *
 * @param theme The theme to write.
 * @returns The CSS text.
 */
export function themeToCss(theme: Theme): string {
  const lines = COLOR_ROLES.map((role) => declaration(cssVariableName(role), theme.colors[role]))
  return [
    `:root[data-theme="${theme.id}"] {`,
    declaration('color-scheme', theme.colorScheme),
    ...lines,
    '}',
  ].join('\n')
}

/**
 * Writes the rule that replaces every colour role with a system colour in forced-colours mode.
 *
 * @returns The CSS text.
 */
export function forcedColorsToCss(): string {
  const lines = COLOR_ROLES.map((role) =>
    declaration(cssVariableName(role), FORCED_COLOR_KEYWORDS[role], 4),
  )
  return ['@media (forced-colors: active) {', '  :root[data-theme] {', ...lines, '  }', '}'].join(
    '\n',
  )
}

/**
 * Builds the whole stylesheet: the shared tokens, every theme, then the forced-colours rule last
 * so that it wins over any theme.
 *
 * @param themes The themes to include.
 * @returns The CSS text, ending in a newline.
 */
export function buildStylesheet(themes: readonly Theme[]): string {
  return `${[baseTokensToCss(), ...themes.map(themeToCss), forcedColorsToCss()].join('\n\n')}\n`
}
