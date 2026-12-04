/**
 * Converts a position to a letter label: 0 is A, 25 is Z, then 26 is AA, 27 is AB, and so on,
 * the way spreadsheet columns are named.
 *
 * @param index The position, counting from 0.
 * @returns The label for that position.
 * @throws {RangeError} If the position is not a whole number of at least 0.
 */
export function toAlphabeticLabel(index: number): string {
  if (!Number.isInteger(index) || index < 0) {
    throw new RangeError(`Label position must be a whole number of at least 0, received ${index}`)
  }
  let label = ''
  let remaining = index + 1
  while (remaining > 0) {
    const digit = (remaining - 1) % 26
    label = String.fromCharCode(65 + digit) + label
    remaining = Math.floor((remaining - 1) / 26)
  }
  return label
}
