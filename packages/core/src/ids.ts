import type { Id } from './schema/primitives'

/**
 * Produces a new unique ID each time it is called.
 */
export type IdGenerator = () => Id

/**
 * Fills a byte array with random values and returns it.
 * Compatible with `crypto.getRandomValues`, which, unlike `crypto.randomUUID`,
 * also works on plain-HTTP LAN pages.
 */
export type FillRandomBytes = (bytes: Uint8Array) => Uint8Array

/**
 * The number of bytes in a UUID.
 */
const UUID_BYTE_LENGTH = 16

/**
 * Formats 16 bytes as a version 4 UUID string. The input is not modified.
 *
 * @param bytes Exactly 16 bytes, normally random.
 * @returns The UUID as a lowercase hyphenated string.
 * @throws {RangeError} If the input is not exactly 16 bytes long.
 */
export function uuidV4FromBytes(bytes: Uint8Array): Id {
  if (bytes.length !== UUID_BYTE_LENGTH) {
    throw new RangeError(`Expected ${UUID_BYTE_LENGTH} bytes, received ${bytes.length}`)
  }
  const versioned = Uint8Array.from(bytes)
  versioned[6] = ((versioned[6] ?? 0) & 0x0f) | 0x40
  versioned[8] = ((versioned[8] ?? 0) & 0x3f) | 0x80
  const hex = Array.from(versioned, (byte) => byte.toString(16).padStart(2, '0')).join('')
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20),
  ].join('-')
}

/**
 * Creates an ID generator that produces random version 4 UUIDs from the given byte source.
 *
 * @param fillRandomBytes The source of random bytes, such as `crypto.getRandomValues`.
 * @returns An ID generator.
 */
export function createRandomIdGenerator(fillRandomBytes: FillRandomBytes): IdGenerator {
  return () => uuidV4FromBytes(fillRandomBytes(new Uint8Array(UUID_BYTE_LENGTH)))
}

/**
 * Creates an ID generator that produces predictable, increasing IDs such as `room-1`, `room-2`.
 * Intended for tests and fixtures, where stable output matters more than uniqueness across runs.
 *
 * @param prefix The text placed before the counter.
 * @returns An ID generator with its own independent counter, starting at 1.
 */
export function createSequentialIdGenerator(prefix = 'id'): IdGenerator {
  let next = 1
  return () => `${prefix}-${next++}`
}
