import { describe, expect, it } from 'vitest'
import { makeAvif, makeJpeg, makePng, makeWebp } from '../testing/bundles'
import { sniffImageMime } from './images'

describe('sniffImageMime', () => {
  it('recognises PNG, JPEG, WebP and AVIF from their first bytes', () => {
    expect(sniffImageMime(makePng())).toBe('image/png')
    expect(sniffImageMime(makeJpeg())).toBe('image/jpeg')
    expect(sniffImageMime(makeWebp())).toBe('image/webp')
    expect(sniffImageMime(makeAvif())).toBe('image/avif')
  })

  it('rejects empty and short input, text, SVG, and containers that are not an allowed image', () => {
    const encode = (text: string): Uint8Array => Uint8Array.from(text, (c) => c.charCodeAt(0))
    expect(sniffImageMime(new Uint8Array())).toBeUndefined()
    expect(sniffImageMime(Uint8Array.from([0x89, 0x50]))).toBeUndefined()
    expect(sniffImageMime(encode('<svg xmlns="http://www.w3.org/2000/svg"></svg>'))).toBeUndefined()
    expect(sniffImageMime(encode('RIFF....WAVEfmt '))).toBeUndefined()
    expect(sniffImageMime(encode('....ftypheic'))).toBeUndefined()
  })
})
