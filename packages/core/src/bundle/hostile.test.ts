import * as fc from 'fast-check'
import { strFromU8, strToU8 } from 'fflate'
import { describe, expect, it } from 'vitest'
import { TEST_TIME, makeJpeg, makePng, patchDeclaredSize, rebuildBundle } from '../testing/bundles'
import { makeDungeon } from '../testing/contract'
import { codesOf } from '../testing/issues'
import { PROPERTY_OPTIONS } from '../testing/moves'
import { createBundle } from './createBundle'
import { readBundle, type BundleReadResult } from './readBundle'

/**
 * Builds a valid bundle of two dungeons and one image.
 *
 * @returns The zip file's bytes.
 */
function validBundle(): Uint8Array {
  return createBundle({
    scope: 'library',
    exportedAt: TEST_TIME,
    appVersion: 'test',
    dungeons: [makeDungeon('a', 'A'), makeDungeon('b', 'B')],
    assets: [{ path: 'assets/map.png', mime: 'image/png', bytes: makePng(300) }],
  })
}

/**
 * Changes the manifest of a bundle.
 *
 * @param bytes The bundle.
 * @param change Changes the manifest's fields in place.
 * @returns The changed bundle.
 */
function editManifest(
  bytes: Uint8Array,
  change: (manifest: Record<string, unknown>) => void,
): Uint8Array {
  return rebuildBundle(bytes, (entries) => {
    const manifest = JSON.parse(strFromU8(entries['manifest.json'] ?? new Uint8Array())) as Record<
      string,
      unknown
    >
    change(manifest)
    entries['manifest.json'] = strToU8(JSON.stringify(manifest))
  })
}

/**
 * Lists the issue codes of a bundle that must have been rejected.
 *
 * @param result The result of reading the bundle.
 * @returns The codes of its issues.
 * @throws {Error} If the bundle was accepted.
 */
function failureCodes(result: BundleReadResult): string[] {
  if (result.ok) throw new Error('Expected the bundle to be rejected')
  return codesOf(result.issues)
}

describe('readBundle with damaged or hostile files', () => {
  it('rejects input that is not a zip file, without throwing', () => {
    const valid = validBundle()
    const inputs = [
      new Uint8Array(),
      Uint8Array.from([1, 2, 3, 4, 5]),
      strToU8('this is just some text, not a zip file'),
      valid.subarray(0, Math.floor(valid.length / 2)),
    ]
    for (const bytes of inputs) {
      expect(failureCodes(readBundle(bytes))).toEqual(['bundle-invalid'])
    }
  })

  it('rejects a missing, unreadable, wrongly labelled or inconsistent manifest', () => {
    const valid = validBundle()
    const broken = [
      rebuildBundle(valid, (entries) => {
        delete entries['manifest.json']
      }),
      rebuildBundle(valid, (entries) => {
        entries['manifest.json'] = strToU8('not json')
      }),
      editManifest(valid, (manifest) => {
        for (const key of Object.keys(manifest)) delete manifest[key]
      }),
      editManifest(valid, (manifest) => {
        manifest['format'] = 'something-else'
      }),
      editManifest(valid, (manifest) => {
        manifest['scope'] = 'dungeon'
      }),
    ]
    for (const bytes of broken) {
      expect(failureCodes(readBundle(bytes))).toEqual(['bundle-manifest-invalid'])
    }
  })

  it('refuses a bundle made by a newer version of the format', () => {
    const newer = editManifest(validBundle(), (manifest) => {
      manifest['formatVersion'] = 2
    })
    expect(failureCodes(readBundle(newer))).toEqual(['bundle-format-unsupported'])
  })

  it('rejects a bundle that lists a dungeon or an image it does not contain', () => {
    const valid = validBundle()
    for (const name of ['dungeons/002.json', 'assets/map.png']) {
      const missing = rebuildBundle(valid, (entries) => {
        delete entries[name]
      })
      expect(failureCodes(readBundle(missing))).toEqual(['bundle-entry-invalid'])
    }
  })

  it('rejects a dungeon file whose ID differs from the manifest', () => {
    const changed = editManifest(validBundle(), (manifest) => {
      const [first] = manifest['dungeons'] as { id: string }[]
      if (first !== undefined) first.id = 'someone-else'
    })
    expect(failureCodes(readBundle(changed))).toEqual(['bundle-entry-invalid'])
  })

  it('reports a dungeon file that is not a valid dungeon for that dungeon alone', () => {
    const damaged = rebuildBundle(validBundle(), (entries) => {
      entries['dungeons/001.json'] = strToU8('{"nope": true}')
    })
    const result = readBundle(damaged)

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.dungeons.map((entry) => entry.result.ok)).toEqual([false, true])
  })

  it('rejects an image whose size or type does not match the manifest', () => {
    const valid = validBundle()
    const wrongSize = rebuildBundle(valid, (entries) => {
      entries['assets/map.png'] = makePng(10)
    })
    const wrongType = rebuildBundle(valid, (entries) => {
      entries['assets/map.png'] = makeJpeg(300)
    })
    expect(failureCodes(readBundle(wrongSize))).toEqual(['bundle-entry-invalid'])
    expect(failureCodes(readBundle(wrongType))).toEqual(['bundle-entry-invalid'])
  })

  it('ignores files that are not part of the format, including ones that try to leave the bundle', () => {
    const padded = rebuildBundle(validBundle(), (entries) => {
      entries['notes.txt'] = strToU8('hello')
      entries['../evil.json'] = strToU8('{}')
      entries['assets/unlisted.png'] = makePng()
      entries['dungeons/999.json'] = strToU8('{}')
    })
    const result = readBundle(padded)

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.dungeons).toHaveLength(2)
    expect(codesOf(result.warnings)).toEqual([
      'bundle-entry-ignored',
      'bundle-entry-ignored',
      'bundle-entry-ignored',
      'bundle-entry-ignored',
    ])
  })
})

describe('readBundle limits', () => {
  it('rejects a bundle file that is too large', () => {
    const result = readBundle(validBundle(), { limits: { maxBundleBytes: 10 } })
    expect(failureCodes(result)).toEqual(['bundle-too-large'])
  })

  it('rejects a bundle with too many entries', () => {
    expect(failureCodes(readBundle(validBundle(), { limits: { maxEntries: 2 } }))).toEqual([
      'bundle-too-large',
    ])
  })

  it('rejects an entry that is too large once decompressed', () => {
    expect(failureCodes(readBundle(validBundle(), { limits: { maxEntryBytes: 100 } }))).toEqual([
      'bundle-too-large',
    ])
  })

  it('rejects a bundle whose entries add up to too much', () => {
    expect(failureCodes(readBundle(validBundle(), { limits: { maxTotalBytes: 1000 } }))).toEqual([
      'bundle-too-large',
    ])
  })

  it('rejects an entry that compresses suspiciously well', () => {
    const limits = { maxCompressionRatio: 2, compressionRatioFloorBytes: 0 }
    expect(failureCodes(readBundle(validBundle(), { limits }))).toEqual(['bundle-too-large'])
  })

  it('rejects a stored entry whose declared size is a lie', () => {
    const withBigImage = createBundle({
      scope: 'dungeon',
      exportedAt: TEST_TIME,
      appVersion: 'test',
      dungeons: [makeDungeon('a')],
      assets: [{ path: 'assets/big.png', mime: 'image/png', bytes: makePng(200_000) }],
    })
    const lying = patchDeclaredSize(withBigImage, 'assets/big.png', 100)

    expect(failureCodes(readBundle(lying))).toEqual(['bundle-invalid'])
  })

  it('never accepts a dungeon from a compressed entry whose declared size is a lie', () => {
    const lying = patchDeclaredSize(validBundle(), 'dungeons/001.json', 10)
    const result = readBundle(lying)

    if (!result.ok) return
    expect(result.dungeons.map((entry) => entry.result.ok)).toEqual([false, true])
  })
})

describe('readBundle never throws', () => {
  it('whatever bytes it is given', () => {
    fc.assert(
      fc.property(fc.uint8Array({ maxLength: 300 }), (bytes) => {
        expect(readBundle(bytes).ok).toBe(false)
      }),
      PROPERTY_OPTIONS,
    )
  })

  it('when a valid bundle has any one byte changed', () => {
    const valid = validBundle()
    fc.assert(
      fc.property(fc.nat(valid.length - 1), fc.integer({ min: 0, max: 255 }), (position, value) => {
        const mutated = Uint8Array.from(valid)
        mutated[position] = value
        expect(() => readBundle(mutated)).not.toThrow()
      }),
      PROPERTY_OPTIONS,
    )
  })
})
