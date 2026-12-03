import type { CommandContext } from '../commands/context'
import { createSequentialIdGenerator } from '../ids'

/**
 * Creates a command context whose IDs are predictable: `id-1`, `id-2` and so on.
 * Each call returns a context with its own counter, starting again at 1.
 *
 * @returns A context for tests.
 */
export function createTestContext(): CommandContext {
  return { newId: createSequentialIdGenerator() }
}
