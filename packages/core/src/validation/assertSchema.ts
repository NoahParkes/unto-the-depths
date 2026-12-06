import type { ZodType } from 'zod'

/**
 * Describes schema problems as one line, each with the field it concerns.
 *
 * @param issues The problems, such as the issues of a failed Zod parse.
 * @returns The problems joined with semicolons, such as `col: Invalid input; row: Required`.
 */
export function describeSchemaIssues(
  issues: readonly { readonly path: readonly PropertyKey[]; readonly message: string }[],
): string {
  return issues
    .map((issue) => `${issue.path.map(String).join('.') || '(value)'}: ${issue.message}`)
    .join('; ')
}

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
  throw new RangeError(
    `The ${description} would not be valid: ${describeSchemaIssues(result.error.issues)}`,
  )
}
