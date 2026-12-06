import { strFromU8, unzipSync, zipSync, type Zippable } from 'fflate'

/**
 * A fixed time for test bundles, 6 December 2026, so that output is the same on every run.
 */
export const TEST_TIME = Date.UTC(2026, 11, 6, 12, 0, 0)

/**
 * Builds bytes that start with a signature and are padded with zeros.
 *
 * @param signature The first bytes.
 * @param length The total length, at least the signature's length.
 * @returns The bytes.
 */
function startingWith(signature: readonly number[], length: number): Uint8Array {
  const bytes = new Uint8Array(Math.max(length, signature.length))
  bytes.set(signature)
  return bytes
}

/**
 * Builds bytes that look like a PNG image to a type check.
 *
 * @param length The total length.
 * @returns The bytes.
 */
export function makePng(length = 64): Uint8Array {
  return startingWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], length)
}

/**
 * Builds bytes that look like a JPEG image to a type check.
 *
 * @param length The total length.
 * @returns The bytes.
 */
export function makeJpeg(length = 64): Uint8Array {
  return startingWith([0xff, 0xd8, 0xff], length)
}

/**
 * Builds bytes that look like a WebP image to a type check.
 *
 * @param length The total length.
 * @returns The bytes.
 */
export function makeWebp(length = 64): Uint8Array {
  return startingWith([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50], length)
}

/**
 * Builds bytes that look like an AVIF image to a type check.
 *
 * @param length The total length.
 * @returns The bytes.
 */
export function makeAvif(length = 64): Uint8Array {
  return startingWith([0, 0, 0, 0x20, 0x66, 0x74, 0x79, 0x70, 0x61, 0x76, 0x69, 0x66], length)
}

/**
 * Opens a zip, lets a test change its entries, and zips them again. Used to damage a valid bundle
 * in specific ways.
 *
 * @param bytes The zip to open.
 * @param change Changes the entries in place: add, replace or delete them by name.
 * @returns The new zip.
 */
export function rebuildBundle(
  bytes: Uint8Array,
  change: (entries: Record<string, Uint8Array>) => void,
): Uint8Array {
  const entries: Record<string, Uint8Array> = unzipSync(bytes)
  change(entries)
  const zippable: Zippable = {}
  for (const [name, data] of Object.entries(entries)) zippable[name] = data
  return zipSync(zippable, { mtime: TEST_TIME })
}

/**
 * Changes the uncompressed size a zip's central directory declares for one entry, without changing
 * the entry itself. This builds the kind of file an attacker uses to hide how large an entry really is.
 *
 * @param bytes The zip to copy.
 * @param name The entry whose declared size to change.
 * @param size The size to declare.
 * @returns A copy of the zip with the size changed.
 * @throws {Error} If the zip has no entry with that name.
 */
export function patchDeclaredSize(bytes: Uint8Array, name: string, size: number): Uint8Array {
  const copy = Uint8Array.from(bytes)
  const view = new DataView(copy.buffer)
  for (let offset = 0; offset + 46 <= copy.length; offset++) {
    if (view.getUint32(offset, true) !== 0x02014b50) continue
    const nameLength = view.getUint16(offset + 28, true)
    const entryName = strFromU8(copy.subarray(offset + 46, offset + 46 + nameLength))
    if (entryName === name) {
      view.setUint32(offset + 24, size, true)
      return copy
    }
  }
  throw new Error(`The zip has no central directory entry named '${name}'`)
}
