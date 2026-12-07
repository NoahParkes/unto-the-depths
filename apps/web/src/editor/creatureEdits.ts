import type { CreatureRef } from '@utd/core'

/**
 * Builds a creature reference without any empty optional fields.
 *
 * @param name The creature's name.
 * @param count How many there are, if more than the default of one.
 * @param creatureId The linked statblock, if any.
 * @returns The reference.
 */
function makeCreature(
  name: string,
  count: number | undefined,
  creatureId: string | undefined,
): CreatureRef {
  return {
    name,
    ...(count === undefined ? {} : { count }),
    ...(creatureId === undefined ? {} : { creatureId }),
  }
}

/**
 * Adds a creature to the end of a list.
 *
 * @param creatures The creatures now.
 * @param name The new creature's name, which is trimmed.
 * @returns The new list, or undefined if the name is empty.
 */
export function addCreature(creatures: CreatureRef[], name: string): CreatureRef[] | undefined {
  const trimmed = name.trim()
  return trimmed === '' ? undefined : [...creatures, makeCreature(trimmed, undefined, undefined)]
}

/**
 * Renames a creature.
 *
 * @param creatures The creatures now.
 * @param index The creature's position.
 * @param name The new name, which is trimmed.
 * @returns The new list, the very same list if the name is unchanged, or undefined if the name is
 * empty or there is no creature at that position.
 */
export function renameCreature(
  creatures: CreatureRef[],
  index: number,
  name: string,
): CreatureRef[] | undefined {
  const creature = creatures[index]
  const trimmed = name.trim()
  if (creature === undefined || trimmed === '') return undefined
  if (trimmed === creature.name) return creatures
  return creatures.map((candidate, position) =>
    position === index ? makeCreature(trimmed, creature.count, creature.creatureId) : candidate,
  )
}

/**
 * Sets how many of a creature there are.
 *
 * @param creatures The creatures now.
 * @param index The creature's position.
 * @param count A whole number of at least 1, or undefined to go back to the default of one.
 * @returns The new list, the very same list if the count is unchanged, or undefined if the count is
 * not valid or there is no creature at that position.
 */
export function setCreatureCount(
  creatures: CreatureRef[],
  index: number,
  count: number | undefined,
): CreatureRef[] | undefined {
  const creature = creatures[index]
  if (creature === undefined) return undefined
  if (count !== undefined && (!Number.isInteger(count) || count < 1)) return undefined
  if (count === creature.count) return creatures
  return creatures.map((candidate, position) =>
    position === index ? makeCreature(creature.name, count, creature.creatureId) : candidate,
  )
}

/**
 * Removes a creature.
 *
 * @param creatures The creatures now.
 * @param index The creature's position.
 * @returns The new list, or undefined if there is no creature at that position.
 */
export function removeCreature(creatures: CreatureRef[], index: number): CreatureRef[] | undefined {
  if (creatures[index] === undefined) return undefined
  return creatures.filter((_, position) => position !== index)
}

/**
 * Writes creatures as text for the reader view.
 *
 * @param creatures The creatures.
 * @returns Text such as `2 × Sickly Crocodile, Tainted Siren`, or an empty string for none.
 */
export function formatCreatures(creatures: readonly CreatureRef[]): string {
  return creatures
    .map((creature) =>
      creature.count === undefined || creature.count === 1
        ? creature.name
        : `${creature.count} × ${creature.name}`,
    )
    .join(', ')
}
