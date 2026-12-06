import { strToU8, zipSync, type Zippable } from 'fflate'
import { DEFAULT_INDENT, serializeDungeon } from '../io/serializeDungeon'
import type { Dungeon } from '../schema/dungeon'
import { findDuplicates } from '../util/duplicates'
import {
  ASSET_PATH_PATTERN,
  BUNDLE_FORMAT,
  CURRENT_BUNDLE_VERSION,
  MANIFEST_PATH,
  dungeonPath,
  type BundleAssetData,
  type BundleManifest,
  type BundleScope,
} from './format'
import { sniffImageMime } from './images'

/**
 * The earliest time a zip file can record for an entry.
 */
const MIN_ZIP_TIME = Date.UTC(1980, 0, 1)

/**
 * The latest time a zip file can record for an entry.
 */
const MAX_ZIP_TIME = Date.UTC(2099, 11, 31)

/**
 * What goes into a bundle.
 *
 * @argument scope One dungeon, or a whole library.
 * @argument dungeons The dungeons to include, which are expected to be valid. A single-dungeon bundle needs exactly one.
 * @argument assets The images to include. Their types must agree with their bytes.
 * @argument exportedAt When the bundle is made, in milliseconds. Passed in so the output is predictable.
 * @argument appVersion The version of the app making the bundle, recorded for information.
 */
export interface BundleInput {
  readonly scope: BundleScope
  readonly dungeons: readonly Dungeon[]
  readonly assets?: readonly BundleAssetData[] | undefined
  readonly exportedAt: number
  readonly appVersion: string
}

/**
 * Throws unless the input is something a bundle can be made from.
 *
 * @param input The input to check.
 * @throws {RangeError} If the time, scope, IDs, asset names or asset types are not acceptable.
 */
function assertBundleInput(input: BundleInput): void {
  if (!Number.isInteger(input.exportedAt) || input.exportedAt < 0) {
    throw new RangeError(
      `exportedAt must be a whole number of at least 0, received ${input.exportedAt}`,
    )
  }
  if (input.scope === 'dungeon' && input.dungeons.length !== 1) {
    throw new RangeError('A single-dungeon bundle must hold exactly one dungeon')
  }
  if (findDuplicates(input.dungeons.map((dungeon) => dungeon.id)).length > 0) {
    throw new RangeError('Two dungeons in a bundle have the same ID')
  }

  const assets = input.assets ?? []
  if (findDuplicates(assets.map((asset) => asset.path)).length > 0) {
    throw new RangeError('Two assets in a bundle have the same path')
  }
  for (const asset of assets) {
    if (!ASSET_PATH_PATTERN.test(asset.path)) {
      throw new RangeError(`'${asset.path}' is not an allowed asset path`)
    }
    if (sniffImageMime(asset.bytes) !== asset.mime) {
      throw new RangeError(`The bytes of '${asset.path}' are not a ${asset.mime} image`)
    }
  }
}

/**
 * Packs dungeons, and optionally their images, into a zip file for export or backup. The result is
 * deterministic: the same input always gives the same bytes. Dungeons are compressed and images are
 * stored as they are, since they are already compressed.
 *
 * @param input What to pack.
 * @returns The zip file's bytes.
 * @throws {RangeError} If the input cannot be made into a bundle, such as a single-dungeon bundle with two dungeons.
 */
export function createBundle(input: BundleInput): Uint8Array {
  assertBundleInput(input)
  const assets = input.assets ?? []

  const manifest: BundleManifest = {
    format: BUNDLE_FORMAT,
    formatVersion: CURRENT_BUNDLE_VERSION,
    appVersion: input.appVersion,
    exportedAt: input.exportedAt,
    scope: input.scope,
    dungeons: input.dungeons.map((dungeon, index) => ({
      id: dungeon.id,
      title: dungeon.title,
      path: dungeonPath(index),
    })),
    assets: assets.map((asset) => ({
      path: asset.path,
      mime: asset.mime,
      size: asset.bytes.length,
    })),
  }

  const entries: Zippable = {
    [MANIFEST_PATH]: strToU8(JSON.stringify(manifest, null, DEFAULT_INDENT)),
  }
  input.dungeons.forEach((dungeon, index) => {
    entries[dungeonPath(index)] = strToU8(serializeDungeon(dungeon))
  })
  for (const asset of assets) entries[asset.path] = [asset.bytes, { level: 0 }]

  const zipTime = Math.min(Math.max(input.exportedAt, MIN_ZIP_TIME), MAX_ZIP_TIME)
  return zipSync(entries, { mtime: zipTime })
}
