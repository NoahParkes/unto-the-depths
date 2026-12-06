import { z } from 'zod'
import { IdSchema } from '../schema/primitives'
import { findDuplicates } from '../util/duplicates'
import { IMAGE_MIMES, type ImageMime } from './images'

/**
 * Identifies a bundle's manifest as belonging to this app.
 */
export const BUNDLE_FORMAT = 'unto-the-depths-bundle'

/**
 * The version of the bundle layout that this code reads and writes. A bundle with a higher
 * version is refused, because it was made by a newer app.
 */
export const CURRENT_BUNDLE_VERSION = 1

/**
 * Where the manifest is stored in a bundle.
 */
export const MANIFEST_PATH = 'manifest.json'

/**
 * The names dungeon files may have: numbered, never named after the dungeon.
 */
export const DUNGEON_PATH_PATTERN = /^dungeons\/[0-9]{3,6}\.json$/

/**
 * The names asset files may have: a folder, then a plain file name with no further folders.
 */
export const ASSET_PATH_PATTERN = /^assets\/[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/

/**
 * The kinds of bundle: one dungeon, or a whole library.
 */
export const BUNDLE_SCOPES = ['dungeon', 'library'] as const

/**
 * A kind of bundle.
 */
export type BundleScope = (typeof BUNDLE_SCOPES)[number]

/**
 * Builds the name of the file that holds the dungeon at a position in a bundle.
 *
 * @param index The dungeon's position, counting from 0.
 * @returns The file name, such as `dungeons/001.json`.
 */
export function dungeonPath(index: number): string {
  return `dungeons/${String(index + 1).padStart(3, '0')}.json`
}

/**
 * Tells whether a zip entry name is one a bundle can contain. Anything else is never extracted.
 *
 * @param name The entry's name.
 * @returns True for the manifest, a dungeon file or an asset file.
 */
export function isKnownEntryName(name: string): boolean {
  return name === MANIFEST_PATH || DUNGEON_PATH_PATTERN.test(name) || ASSET_PATH_PATTERN.test(name)
}

/**
 * The manifest, which says what a bundle holds. Each dungeon's ID and title are listed so a library
 * can be shown without opening every file, and each asset's type and size so they can be checked.
 *
 * @argument format Always {@link BUNDLE_FORMAT}.
 * @argument formatVersion The layout version, {@link CURRENT_BUNDLE_VERSION} for this code.
 * @argument appVersion The version of the app that made the bundle, for information.
 * @argument exportedAt When the bundle was made, in milliseconds.
 * @argument scope One dungeon, or a whole library.
 * @argument dungeons The dungeon files, in order.
 * @argument assets The asset files.
 */
export const BundleManifestSchema = z
  .strictObject({
    format: z.literal(BUNDLE_FORMAT),
    formatVersion: z.literal(CURRENT_BUNDLE_VERSION),
    appVersion: z.string(),
    exportedAt: z.int().min(0),
    scope: z.enum(BUNDLE_SCOPES),
    dungeons: z.array(
      z.strictObject({
        id: IdSchema,
        title: z.string(),
        path: z.string().regex(DUNGEON_PATH_PATTERN),
      }),
    ),
    assets: z.array(
      z.strictObject({
        path: z.string().regex(ASSET_PATH_PATTERN),
        mime: z.enum(IMAGE_MIMES),
        size: z.int().min(0),
      }),
    ),
  })
  .refine((manifest) => manifest.scope !== 'dungeon' || manifest.dungeons.length === 1, {
    message: 'A single-dungeon bundle must list exactly one dungeon',
    path: ['dungeons'],
  })
  .refine(
    (manifest) =>
      findDuplicates([
        ...manifest.dungeons.map((d) => d.path),
        ...manifest.assets.map((a) => a.path),
      ]).length === 0 && findDuplicates(manifest.dungeons.map((d) => d.id)).length === 0,
    { message: 'A path or dungeon ID is listed more than once', path: ['dungeons'] },
  )

/**
 * The manifest of a bundle.
 */
export type BundleManifest = z.infer<typeof BundleManifestSchema>

/**
 * An image stored in a bundle.
 *
 * @argument path The asset's name in the bundle, such as `assets/map.png`.
 * @argument mime The kind of image, which must agree with the bytes.
 * @argument bytes The file's contents.
 */
export interface BundleAssetData {
  readonly path: string
  readonly mime: ImageMime
  readonly bytes: Uint8Array
}

/**
 * The limits applied when reading a bundle, which protect against files built to exhaust memory.
 *
 * @argument maxBundleBytes The largest bundle accepted, in bytes.
 * @argument maxEntries The most entries accepted, counting ones that are ignored.
 * @argument maxEntryBytes The largest single entry once decompressed, in bytes.
 * @argument maxTotalBytes The most all accepted entries may add up to once decompressed, in bytes.
 * @argument maxCompressionRatio The most an entry may shrink when compressed, as a ratio, such as 200 for 200 to 1.
 * @argument compressionRatioFloorBytes Entries smaller than this are not checked against the ratio, because tiny files compress well legitimately.
 */
export interface BundleLimits {
  readonly maxBundleBytes: number
  readonly maxEntries: number
  readonly maxEntryBytes: number
  readonly maxTotalBytes: number
  readonly maxCompressionRatio: number
  readonly compressionRatioFloorBytes: number
}

/**
 * The limits used unless a caller gives others.
 */
export const DEFAULT_BUNDLE_LIMITS: BundleLimits = {
  maxBundleBytes: 100 * 1024 * 1024,
  maxEntries: 10_000,
  maxEntryBytes: 50 * 1024 * 1024,
  maxTotalBytes: 300 * 1024 * 1024,
  maxCompressionRatio: 200,
  compressionRatioFloorBytes: 1024 * 1024,
}
