import { unzipSync } from 'fflate'
import { describe, expect, it } from 'vitest'
import { makeDungeon } from '../testing/contract'
import { createEchoingCisternFixture } from '../testing/echoingCistern'
import { TEST_TIME, makeAvif, makeJpeg, makePng, makeWebp } from '../testing/bundles'
import { createBundle, type BundleInput } from './createBundle'
import { BUNDLE_FORMAT } from './format'
import { readBundle } from './readBundle'

const BASE = { exportedAt: TEST_TIME, appVersion: '0.0.0-test' } as const

describe('createBundle and readBundle', () => {
  it('round trip a single dungeon, with its manifest', () => {
    const original = createEchoingCisternFixture()
    const result = readBundle(createBundle({ ...BASE, scope: 'dungeon', dungeons: [original] }))

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.manifest).toMatchObject({
      format: BUNDLE_FORMAT,
      formatVersion: 1,
      scope: 'dungeon',
      appVersion: '0.0.0-test',
      exportedAt: TEST_TIME,
      dungeons: [{ id: 'echoing-cistern', title: 'Echoing Cistern', path: 'dungeons/001.json' }],
      assets: [],
    })
    expect(result.warnings).toEqual([])
    const entry = result.dungeons[0]
    expect(entry?.result.ok).toBe(true)
    if (entry?.result.ok) expect(entry.result.dungeon).toEqual(original)
  })

  it('round trip a library with several dungeons and every kind of image, keeping their order', () => {
    const input: BundleInput = {
      ...BASE,
      scope: 'library',
      dungeons: [createEchoingCisternFixture(), makeDungeon('a', 'A'), makeDungeon('b', 'B')],
      assets: [
        { path: 'assets/map.png', mime: 'image/png', bytes: makePng(200) },
        { path: 'assets/photo.jpg', mime: 'image/jpeg', bytes: makeJpeg(300) },
        { path: 'assets/art.webp', mime: 'image/webp', bytes: makeWebp(150) },
        { path: 'assets/icon.avif', mime: 'image/avif', bytes: makeAvif(90) },
      ],
    }
    const result = readBundle(createBundle(input))

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.manifest.dungeons.map((entry) => entry.id)).toEqual(['echoing-cistern', 'a', 'b'])
    expect(result.dungeons.map((entry) => entry.result.ok)).toEqual([true, true, true])
    expect(result.assets).toEqual(input.assets)
    expect(result.warnings).toEqual([])
  })

  it('is deterministic: the same input gives the same bytes', () => {
    const input: BundleInput = {
      ...BASE,
      scope: 'dungeon',
      dungeons: [createEchoingCisternFixture()],
    }
    expect(createBundle(input)).toEqual(createBundle(input))
  })

  it('compresses dungeons and stores images as they are', () => {
    const bytes = createBundle({
      ...BASE,
      scope: 'library',
      dungeons: [makeDungeon('a')],
      assets: [{ path: 'assets/map.png', mime: 'image/png', bytes: makePng(500) }],
    })
    const methods: Record<string, number> = {}
    unzipSync(bytes, {
      filter(file) {
        methods[file.name] = file.compression
        return false
      },
    })
    expect(methods).toEqual({ 'manifest.json': 8, 'dungeons/001.json': 8, 'assets/map.png': 0 })
  })

  it('accepts an export time that a zip file cannot store, and keeps the exact time in the manifest', () => {
    const bytes = createBundle({
      ...BASE,
      exportedAt: 0,
      scope: 'dungeon',
      dungeons: [makeDungeon('a')],
    })
    const result = readBundle(bytes)
    expect(result.ok && result.manifest.exportedAt).toBe(0)
  })

  it('refuses to make a bundle with the wrong number of dungeons, repeated IDs or a bad time', () => {
    const one = makeDungeon('a')
    expect(() => createBundle({ ...BASE, scope: 'dungeon', dungeons: [] })).toThrow(RangeError)
    expect(() =>
      createBundle({ ...BASE, scope: 'dungeon', dungeons: [one, makeDungeon('b')] }),
    ).toThrow(RangeError)
    expect(() => createBundle({ ...BASE, scope: 'library', dungeons: [one, one] })).toThrow(
      RangeError,
    )
    for (const exportedAt of [-1, 1.5, Number.NaN]) {
      expect(() =>
        createBundle({ ...BASE, exportedAt, scope: 'dungeon', dungeons: [one] }),
      ).toThrow(RangeError)
    }
  })

  it('refuses to make a bundle with an asset that has a bad path, a repeated path or the wrong type', () => {
    const png = makePng()
    const make = (assets: BundleInput['assets']): Uint8Array =>
      createBundle({ ...BASE, scope: 'library', dungeons: [makeDungeon('a')], assets })

    for (const path of ['map.png', 'assets/../map.png', 'assets/sub/map.png', 'assets/a b.png']) {
      expect(() => make([{ path, mime: 'image/png', bytes: png }])).toThrow(RangeError)
    }
    expect(() => make([{ path: 'assets/a.png', mime: 'image/jpeg', bytes: png }])).toThrow(
      RangeError,
    )
    const twice = { path: 'assets/a.png', mime: 'image/png', bytes: png } as const
    expect(() => make([twice, twice])).toThrow(RangeError)
  })
})
