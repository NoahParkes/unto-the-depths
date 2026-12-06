import { strFromU8, unzipSync } from 'fflate'
import { parseDungeonJson, type ParseResult } from '../io/parseDungeon'
import { describeSchemaIssues } from '../validation/assertSchema'
import { createIssue, type IssueCode, type ValidationIssue } from '../validation/issue'
import { isRecord } from '../util/records'
import {
  BundleManifestSchema,
  CURRENT_BUNDLE_VERSION,
  DEFAULT_BUNDLE_LIMITS,
  MANIFEST_PATH,
  isKnownEntryName,
  type BundleAssetData,
  type BundleLimits,
  type BundleManifest,
} from './format'
import { sniffImageMime } from './images'

/**
 * One dungeon read from a bundle.
 *
 * @argument path The dungeon's file name in the bundle.
 * @argument title The title the manifest lists for it.
 * @argument result The outcome of parsing the dungeon, which can fail for one dungeon while the others succeed.
 */
export interface BundleDungeon {
  readonly path: string
  readonly title: string
  readonly result: ParseResult
}

/**
 * The outcome of reading a bundle.
 *
 * @argument manifest On success, the bundle's manifest.
 * @argument dungeons On success, each dungeon in the manifest's order, each with its own parse result.
 * @argument assets On success, the images, each checked against the manifest.
 * @argument warnings On success, things that were ignored, such as files the manifest does not list.
 * @argument issues On failure, why the bundle could not be read.
 */
export type BundleReadResult =
  | {
      readonly ok: true
      readonly manifest: BundleManifest
      readonly dungeons: readonly BundleDungeon[]
      readonly assets: readonly BundleAssetData[]
      readonly warnings: readonly ValidationIssue[]
    }
  | { readonly ok: false; readonly issues: readonly ValidationIssue[] }

/**
 * Choices for reading a bundle.
 *
 * @argument limits Limits to use in place of the defaults. Any that are left out keep their default.
 */
export interface ReadBundleOptions {
  readonly limits?: Partial<BundleLimits> | undefined
}

/**
 * A problem that stops a bundle being read. It is thrown inside this module and turned into an issue
 * before anything leaves it.
 */
class BundleProblem extends Error {
  /**
   * What kind of problem it is.
   */
  readonly code: IssueCode

  /**
   * Creates a problem.
   *
   * @param code What kind of problem it is.
   * @param message An explanation fit to show the user.
   */
  constructor(code: IssueCode, message: string) {
    super(message)
    this.name = 'BundleProblem'
    this.code = code
  }
}

/**
 * Unzips the entries a bundle may contain, applying the limits before anything is decompressed and
 * checking afterwards that each entry is the size it claimed. Entries with other names are never
 * extracted.
 *
 * @param bytes The zip file.
 * @param limits The limits to apply.
 * @returns The extracted files, and the names of entries that were skipped.
 * @throws {BundleProblem} If the zip is unreadable, too large, or lies about the size of an entry.
 */
function unzipChecked(
  bytes: Uint8Array,
  limits: BundleLimits,
): { files: Record<string, Uint8Array>; ignored: string[] } {
  if (bytes.length > limits.maxBundleBytes) {
    throw new BundleProblem('bundle-too-large', 'The bundle file is too large.')
  }

  const declared = new Map<string, number>()
  const ignored: string[] = []
  let entryCount = 0
  let totalBytes = 0

  let files: Record<string, Uint8Array>
  try {
    files = unzipSync(bytes, {
      filter(file) {
        entryCount += 1
        if (entryCount > limits.maxEntries) {
          throw new BundleProblem('bundle-too-large', 'The bundle contains too many files.')
        }
        if (!isKnownEntryName(file.name)) {
          ignored.push(file.name)
          return false
        }
        if (file.compression !== 0 && file.compression !== 8) {
          throw new BundleProblem(
            'bundle-invalid',
            `'${file.name}' uses a compression method that is not supported.`,
          )
        }
        if (file.originalSize > limits.maxEntryBytes) {
          throw new BundleProblem('bundle-too-large', `'${file.name}' is too large.`)
        }
        totalBytes += file.originalSize
        if (totalBytes > limits.maxTotalBytes) {
          throw new BundleProblem('bundle-too-large', 'The bundle expands to too much data.')
        }
        const ratio = file.originalSize / Math.max(file.size, 1)
        if (
          file.originalSize >= limits.compressionRatioFloorBytes &&
          ratio > limits.maxCompressionRatio
        ) {
          throw new BundleProblem(
            'bundle-too-large',
            `'${file.name}' is compressed suspiciously well.`,
          )
        }
        declared.set(file.name, file.originalSize)
        return true
      },
    })
  } catch (error) {
    if (error instanceof BundleProblem) throw error
    const reason = error instanceof Error ? error.message : String(error)
    throw new BundleProblem('bundle-invalid', `The file is not a readable bundle: ${reason}`)
  }

  for (const [name, size] of declared) {
    if (files[name]?.length !== size) {
      throw new BundleProblem('bundle-invalid', `'${name}' is not the size the bundle says it is.`)
    }
  }
  return { files, ignored }
}

/**
 * Reads and checks the manifest.
 *
 * @param files The extracted files.
 * @returns The manifest.
 * @throws {BundleProblem} If the manifest is missing, unreadable, from a newer app or invalid.
 */
function readManifest(files: Record<string, Uint8Array>): BundleManifest {
  const bytes = files[MANIFEST_PATH]
  if (bytes === undefined) {
    throw new BundleProblem('bundle-manifest-invalid', 'The bundle has no manifest.')
  }

  let value: unknown
  try {
    value = JSON.parse(strFromU8(bytes))
  } catch {
    throw new BundleProblem('bundle-manifest-invalid', 'The bundle manifest is not valid JSON.')
  }

  if (
    isRecord(value) &&
    typeof value['formatVersion'] === 'number' &&
    value['formatVersion'] > CURRENT_BUNDLE_VERSION
  ) {
    throw new BundleProblem(
      'bundle-format-unsupported',
      'This bundle was made by a newer version of the app. Update the app to open it.',
    )
  }

  const parsed = BundleManifestSchema.safeParse(value)
  if (!parsed.success) {
    throw new BundleProblem(
      'bundle-manifest-invalid',
      `The bundle manifest is not valid: ${describeSchemaIssues(parsed.error.issues)}`,
    )
  }
  return parsed.data
}

/**
 * Fetches a file the manifest lists.
 *
 * @param files The extracted files.
 * @param path The file's name.
 * @param description What the file is, for the error message.
 * @returns The file's bytes.
 * @throws {BundleProblem} If the bundle does not contain the file.
 */
function requireFile(
  files: Record<string, Uint8Array>,
  path: string,
  description: string,
): Uint8Array {
  const bytes = files[path]
  if (bytes === undefined) {
    throw new BundleProblem(
      'bundle-entry-invalid',
      `The manifest lists ${description} '${path}', which is not in the bundle.`,
    )
  }
  return bytes
}

/**
 * Reads a bundle made by {@link createBundle}, safely. Limits are applied before decompression,
 * sizes and image types are checked against the manifest, every dungeon goes through
 * {@link parseDungeonJson}, and files the manifest does not list are ignored with a warning.
 * It never throws, whatever it is given.
 *
 * @param bytes The zip file.
 * @param options Choices for reading.
 * @returns What the bundle holds, or why it could not be read.
 */
export function readBundle(bytes: Uint8Array, options: ReadBundleOptions = {}): BundleReadResult {
  const limits: BundleLimits = { ...DEFAULT_BUNDLE_LIMITS, ...options.limits }

  try {
    const { files, ignored } = unzipChecked(bytes, limits)
    const manifest = readManifest(files)

    const dungeons = manifest.dungeons.map((entry): BundleDungeon => {
      const result = parseDungeonJson(strFromU8(requireFile(files, entry.path, 'a dungeon')))
      if (result.ok && result.dungeon.id !== entry.id) {
        throw new BundleProblem(
          'bundle-entry-invalid',
          `The dungeon file '${entry.path}' holds '${result.dungeon.id}', but the manifest says '${entry.id}'.`,
        )
      }
      return { path: entry.path, title: entry.title, result }
    })

    const assets = manifest.assets.map((entry): BundleAssetData => {
      const data = requireFile(files, entry.path, 'an asset')
      if (data.length !== entry.size) {
        throw new BundleProblem(
          'bundle-entry-invalid',
          `'${entry.path}' is not the size the manifest says.`,
        )
      }
      if (sniffImageMime(data) !== entry.mime) {
        throw new BundleProblem(
          'bundle-entry-invalid',
          `'${entry.path}' is not a ${entry.mime} image.`,
        )
      }
      return { path: entry.path, mime: entry.mime, bytes: data }
    })

    const listed = new Set([
      MANIFEST_PATH,
      ...manifest.dungeons.map((entry) => entry.path),
      ...manifest.assets.map((entry) => entry.path),
    ])
    const unlisted = [
      ...Object.keys(files).filter((name) => !listed.has(name)),
      ...ignored.filter((name) => !name.endsWith('/')),
    ]
    const warnings = unlisted.map((name) =>
      createIssue(
        'bundle-entry-ignored',
        `The bundle contains '${name}', which is not part of the format, so it was ignored.`,
        [name],
      ),
    )

    return { ok: true, manifest, dungeons, assets, warnings }
  } catch (error) {
    const issue =
      error instanceof BundleProblem
        ? createIssue(error.code, error.message, [])
        : createIssue(
            'bundle-invalid',
            `The bundle could not be read: ${error instanceof Error ? error.message : String(error)}`,
            [],
          )
    return { ok: false, issues: [issue] }
  }
}
