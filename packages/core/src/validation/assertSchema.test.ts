import { describe, expect, it } from 'vitest'
import { CellSchema } from '../schema/primitives'
import { assertSchema } from './assertSchema'

describe('assertSchema', () => {
  it('does nothing for a value the schema accepts', () => {
    expect(() => assertSchema(CellSchema, { col: 1, row: 2 }, 'cell')).not.toThrow()
  })

  it('throws a RangeError that names the thing checked and the field at fault', () => {
    expect(() => assertSchema(CellSchema, { col: 1.5, row: 2 }, 'cell')).toThrow(RangeError)
    expect(() => assertSchema(CellSchema, { col: 1.5, row: 2 }, 'cell')).toThrow(/cell.*col/)
  })
})
