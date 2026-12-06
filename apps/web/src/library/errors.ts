/**
 * The sentence used when nothing more specific is known about a failure.
 */
export const GENERIC_ERROR = 'Something went wrong.'

/**
 * Turns anything that was thrown into a sentence to show the person.
 *
 * @param error The thrown value.
 * @returns The error's own message when it has one, otherwise {@link GENERIC_ERROR}.
 */
export function describeError(error: unknown): string {
  if (error instanceof Error && error.message.trim() !== '') return error.message
  return GENERIC_ERROR
}
