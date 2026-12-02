import { describe, expect, it } from 'vitest'
import { createRandomIdGenerator, createSequentialIdGenerator, uuidV4FromBytes } from './ids'
import { IdSchema } from './schema/primitives'

const UUID_V4_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/

/**
 * Creates a deterministic byte source that fills each request with an incrementing value.
 *
 * @returns A function with the same shape as a real random byte source.
 */
function createFakeBytes(): (bytes: Uint8Array) => Uint8Array {
  let counter = 0
  return (bytes) => {
    bytes.fill(counter)
    counter += 1
    return bytes
  }
}

describe('uuidV4FromBytes', () => {
  it('sets the version and variant bits for known inputs', () => {
    expect(uuidV4FromBytes(new Uint8Array(16).fill(0x00))).toBe(
      '00000000-0000-4000-8000-000000000000',
    )
    expect(uuidV4FromBytes(new Uint8Array(16).fill(0xff))).toBe(
      'ffffffff-ffff-4fff-bfff-ffffffffffff',
    )
  })

  it('produces a valid version 4 UUID that is also a valid Id', () => {
    const id = uuidV4FromBytes(Uint8Array.from({ length: 16 }, (_, index) => index * 16 + 7))
    expect(id).toMatch(UUID_V4_PATTERN)
    expect(IdSchema.safeParse(id).success).toBe(true)
  })

  it('does not modify its input', () => {
    const bytes = new Uint8Array(16).fill(0xff)
    uuidV4FromBytes(bytes)
    expect(bytes).toEqual(new Uint8Array(16).fill(0xff))
  })

  it('rejects input that is not exactly 16 bytes', () => {
    expect(() => uuidV4FromBytes(new Uint8Array(15))).toThrow(RangeError)
    expect(() => uuidV4FromBytes(new Uint8Array(17))).toThrow(RangeError)
  })
})

describe('createRandomIdGenerator', () => {
  it('builds each ID from 16 bytes requested from the injected source', () => {
    const requestedLengths: number[] = []
    const fakeBytes = createFakeBytes()
    const generate = createRandomIdGenerator((bytes) => {
      requestedLengths.push(bytes.length)
      return fakeBytes(bytes)
    })

    expect(generate()).toBe('00000000-0000-4000-8000-000000000000')
    expect(generate()).toBe('01010101-0101-4101-8101-010101010101')
    expect(requestedLengths).toEqual([16, 16])
  })
})

describe('createSequentialIdGenerator', () => {
  it('counts upwards from 1 using the given prefix', () => {
    const generate = createSequentialIdGenerator('room')
    expect([generate(), generate(), generate()]).toEqual(['room-1', 'room-2', 'room-3'])
    expect(createSequentialIdGenerator()()).toBe('id-1')
  })

  it('keeps an independent counter for each generator', () => {
    const first = createSequentialIdGenerator()
    const second = createSequentialIdGenerator()
    first()
    first()
    expect(second()).toBe('id-1')
  })
})
