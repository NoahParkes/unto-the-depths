/**
 * A colour as red, green and blue channels, each from 0 to 255.
 */
export type Rgb = readonly [number, number, number]

/**
 * Matches a colour written as `#rgb` or `#rrggbb`, in either case.
 */
const HEX_PATTERN = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i

/**
 * Reads a hex colour.
 *
 * @param hex The colour, written as `#rgb` or `#rrggbb`.
 * @returns Its red, green and blue channels, each from 0 to 255.
 * @throws {RangeError} If the text is not a hex colour.
 */
export function parseHexColor(hex: string): Rgb {
  const digits = HEX_PATTERN.exec(hex)?.[1]
  if (digits === undefined) {
    throw new RangeError(`'${hex}' is not a hex colour such as #1a2b3c or #abc`)
  }
  const full = digits.length === 3 ? [...digits].map((digit) => digit + digit).join('') : digits
  return [
    Number.parseInt(full.slice(0, 2), 16),
    Number.parseInt(full.slice(2, 4), 16),
    Number.parseInt(full.slice(4, 6), 16),
  ]
}

/**
 * Converts one colour channel to its linear-light value, as the WCAG contrast formula requires.
 *
 * @param value The channel, from 0 to 255.
 * @returns The linear value, from 0 to 1.
 */
function linearChannel(value: number): number {
  const scaled = value / 255
  return scaled <= 0.04045 ? scaled / 12.92 : ((scaled + 0.055) / 1.055) ** 2.4
}

/**
 * Works out how bright a colour looks, on a scale where black is 0 and white is 1.
 *
 * @param hex The colour, written as `#rgb` or `#rrggbb`.
 * @returns The relative luminance, as defined by WCAG.
 * @throws {RangeError} If the text is not a hex colour.
 */
export function relativeLuminance(hex: string): number {
  const [red, green, blue] = parseHexColor(hex)
  return 0.2126 * linearChannel(red) + 0.7152 * linearChannel(green) + 0.0722 * linearChannel(blue)
}

/**
 * Works out the WCAG contrast ratio between two colours, which does not depend on their order.
 *
 * @param first One colour, written as `#rgb` or `#rrggbb`.
 * @param second The other colour.
 * @returns The ratio, from 1 (identical) to 21 (black on white).
 * @throws {RangeError} If either text is not a hex colour.
 */
export function contrastRatio(first: string, second: string): number {
  const a = relativeLuminance(first)
  const b = relativeLuminance(second)
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}
