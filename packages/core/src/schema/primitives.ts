import { z } from 'zod'
import { DIRECTIONS, type Cell } from '../grid'

/**
 * Schema for the unique identifier of any entity in a dungeon document.
 */
export const IdSchema = z.string().min(1)

/**
 * The unique identifier of any entity in a dungeon document.
 */
export type Id = z.infer<typeof IdSchema>

/**
 * Schema for a cardinal direction, built from the grid's single source of truth.
 */
export const DirectionSchema = z.enum(DIRECTIONS)

/**
 * Schema for a grid cell. Coordinates must be integers, and unknown fields are rejected
 * because they indicate a wrongly shaped value, not an extension.
 * The `satisfies` check keeps this schema compatible with the {@link Cell} interface.
 */
export const CellSchema = z.strictObject({ col: z.int(), row: z.int() }) satisfies z.ZodType<Cell>
