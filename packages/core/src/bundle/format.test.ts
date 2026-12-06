import { describe, expect, it } from 'vitest'
import {
  ASSET_PATH_PATTERN,
  BUNDLE_FORMAT,
  BundleManifestSchema,
  DUNGEON_PATH_PATTERN,
  dungeonPath,
  isKnownEntryName,
} from './format'

/**
 * Builds a valid manifest, with changes applied on top.
 *
 * @param changes Fields to replace.
 * @returns The manifest as plain data.
 */
function manifest(changes: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    format: BUNDLE_FORMAT,
    formatVersion: 1,
    appVersion: '1.0.0',
    exportedAt: 1_700_000_000_000,
    scope: 'library',
    dungeons: [
      { id: 'a', title: 'A', path: 'dungeons/001.json' },
      { id: 'b', title: 'B', path: 'dungeons/002.json' },
    ],
    assets: [{ path: 'assets/map.png', mime: 'image/png', size: 10 }],
    ...changes,
  }
}

describe('dungeonPath', () => {
  it('numbers dungeons from 1, padded to at least three digits', () => {
    expect(dungeonPath(0)).toBe('dungeons/001.json')
    expect(dungeonPath(41)).toBe('dungeons/042.json')
    expect(dungeonPath(999)).toBe('dungeons/1000.json')
  })
})

describe('entry names', () => {
  it('accept numbered dungeon files and plain asset files, and nothing that could leave the bundle', () => {
    for (const name of [
      'manifest.json',
      'dungeons/001.json',
      'assets/map.png',
      'assets/a-b_c.2.webp',
    ]) {
      expect(isKnownEntryName(name)).toBe(true)
    }
    for (const name of [
      '../manifest.json',
      '/manifest.json',
      'dungeons/1.json',
      'dungeons/001.json/',
      'dungeons/../001.json',
      'assets/../x.png',
      'assets/sub/x.png',
      'assets/.hidden',
      'assets/a b.png',
      'assets\\x.png',
      'notes.txt',
      '',
    ]) {
      expect(isKnownEntryName(name)).toBe(false)
    }
    expect(DUNGEON_PATH_PATTERN.test('dungeons/001.json')).toBe(true)
    expect(ASSET_PATH_PATTERN.test(`assets/${'a'.repeat(101)}`)).toBe(false)
  })
})

describe('BundleManifestSchema', () => {
  it('accepts a valid manifest', () => {
    expect(BundleManifestSchema.safeParse(manifest()).success).toBe(true)
  })

  it('rejects a wrong format, another layout version, unknown fields and an unknown scope', () => {
    for (const changes of [
      { format: 'other' },
      { formatVersion: 2 },
      { extra: true },
      { scope: 'everything' },
      { exportedAt: -1 },
    ]) {
      expect(BundleManifestSchema.safeParse(manifest(changes)).success).toBe(false)
    }
  })

  it('rejects paths that are not allowed, repeated paths and repeated dungeon IDs', () => {
    const dungeon = (id: string, path: string) => ({ id, title: id, path })
    const bad = [
      { dungeons: [dungeon('a', '../x.json')] },
      { assets: [{ path: 'assets/../x.png', mime: 'image/png', size: 1 }] },
      { assets: [{ path: 'assets/a.svg', mime: 'image/svg+xml', size: 1 }] },
      { dungeons: [dungeon('a', 'dungeons/001.json'), dungeon('b', 'dungeons/001.json')] },
      { dungeons: [dungeon('a', 'dungeons/001.json'), dungeon('a', 'dungeons/002.json')] },
    ]
    for (const changes of bad) {
      expect(BundleManifestSchema.safeParse(manifest(changes)).success).toBe(false)
    }
  })

  it('requires a single-dungeon bundle to list exactly one dungeon', () => {
    expect(BundleManifestSchema.safeParse(manifest({ scope: 'dungeon' })).success).toBe(false)
    const one = { scope: 'dungeon', dungeons: [{ id: 'a', title: 'A', path: 'dungeons/001.json' }] }
    expect(BundleManifestSchema.safeParse(manifest(one)).success).toBe(true)
  })
})
