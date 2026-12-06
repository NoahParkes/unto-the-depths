/**
 * The kinds of image a bundle may hold. SVG is left out on purpose, because it can carry scripts.
 */
export const IMAGE_MIMES = ['image/png', 'image/jpeg', 'image/webp', 'image/avif'] as const

/**
 * A kind of image a bundle may hold.
 */
export type ImageMime = (typeof IMAGE_MIMES)[number]

/**
 * Converts text to the byte values of its characters. Only meant for plain ASCII text.
 *
 * @param text The text to convert.
 * @returns The byte values.
 */
function asciiBytes(text: string): number[] {
  return Array.from(text, (character) => character.charCodeAt(0))
}

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
const JPEG_SIGNATURE = [0xff, 0xd8, 0xff]
const RIFF = asciiBytes('RIFF')
const WEBP = asciiBytes('WEBP')
const FTYP = asciiBytes('ftyp')
const AVIF_BRANDS = [asciiBytes('avif'), asciiBytes('avis')]

/**
 * Tests whether bytes at a position match an expected sequence.
 *
 * @param bytes The bytes to read.
 * @param offset The position to start at.
 * @param expected The byte values that must be found there.
 * @returns True if every expected value is found, in order.
 */
function hasBytesAt(bytes: Uint8Array, offset: number, expected: readonly number[]): boolean {
  return expected.every((value, index) => bytes[offset + index] === value)
}

/**
 * Works out what kind of image some bytes claim to be, from their first bytes. This only catches
 * a file that is disguised as an image, and it does not prove the image is valid or safe to decode.
 *
 * @param bytes The file's contents.
 * @returns The kind of image, or undefined if the bytes do not start like any allowed image.
 */
export function sniffImageMime(bytes: Uint8Array): ImageMime | undefined {
  if (hasBytesAt(bytes, 0, PNG_SIGNATURE)) return 'image/png'
  if (hasBytesAt(bytes, 0, JPEG_SIGNATURE)) return 'image/jpeg'
  if (hasBytesAt(bytes, 0, RIFF) && hasBytesAt(bytes, 8, WEBP)) return 'image/webp'
  if (hasBytesAt(bytes, 4, FTYP) && AVIF_BRANDS.some((brand) => hasBytesAt(bytes, 8, brand))) {
    return 'image/avif'
  }
  return undefined
}
