import type { IdGenerator } from '../ids'

/**
 * The outside services every command depends on, passed in so commands stay pure and testable.
 *
 * @argument newId Produces a fresh ID for each new entity a command creates.
 */
export interface CommandContext {
  readonly newId: IdGenerator
}
