import type { ZodType } from 'zod'

/**
 * Throws unless a value satisfies a schema. Commands use this to confirm that an edit has not made
 * part of the document invalid, so a command can never produce an invalid document.
 *
 * @param schema The schema the value must satisfy.
 * @param value The value to check.
 * @param description What the value is, used in the error message, such as `feature`.
 * @throws {RangeError} If the value does not satisfy the schema. The message lists each problem with its field.
 */
export function assertSchema(schema: ZodType, value: unknown, description: string): void {
  const result = schema.safeParse(value)
  if (result.success) return
  const problems = result.error.issues.map((issue) => {
    const field = issue.path.map(String).join('.') || '(value)'
    return `${field}: ${issue.message}`
  })
  throw new RangeError(`The ${description} would not be valid: ${problems.join('; ')}`)
}
