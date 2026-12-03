import { insertAt, moveItem, removeAt, replaceAt } from './arrays'

/**
 * Anything with a unique ID, such as a feature, a part or a special rule.
 *
 * @argument id The item's unique identifier.
 */
export interface Identified {
  readonly id: string
}

/**
 * Finds the position of the item with a given ID.
 *
 * @param items The list to search.
 * @param id The ID to look for.
 * @param description What the items are, used in the error message, such as `feature`.
 * @returns The position of the item.
 * @throws {RangeError} If no item has that ID.
 */
export function requireIndexById<T extends Identified>(
  items: readonly T[],
  id: string,
  description: string,
): number {
  const index = items.findIndex((item) => item.id === id)
  if (index === -1) throw new RangeError(`Unknown ${description} '${id}'`)
  return index
}

/**
 * Returns a copy of a list with an item added. The original list is not modified.
 *
 * @param items The list to add to.
 * @param item The item to add.
 * @param index The position the item will have. Defaults to the end of the list.
 * @returns A new list containing the item.
 * @throws {RangeError} If the position is not a whole number from 0 to the list length.
 */
export function addItem<T>(items: T[], item: T, index: number = items.length): T[] {
  return insertAt(items, index, item)
}

/**
 * Returns a copy of a list without the item that has a given ID. The original list is not modified.
 *
 * @param items The list to remove from.
 * @param id The ID of the item to remove.
 * @param description What the items are, used in the error message.
 * @returns A new list without that item.
 * @throws {RangeError} If no item has that ID.
 */
export function removeById<T extends Identified>(items: T[], id: string, description: string): T[] {
  return removeAt(items, requireIndexById(items, id, description))
}

/**
 * Returns a list with an item moved to a new position. When the item is already there, the original
 * list is returned as it is.
 *
 * @param items The list to reorder. It is not modified.
 * @param id The ID of the item to move.
 * @param toIndex The position the item should have in the result.
 * @param description What the items are, used in the error message.
 * @returns The reordered list, or the original when nothing moves.
 * @throws {RangeError} If no item has that ID, or the position is outside the list.
 */
export function moveById<T extends Identified>(
  items: T[],
  id: string,
  toIndex: number,
  description: string,
): T[] {
  const fromIndex = requireIndexById(items, id, description)
  return fromIndex === toIndex ? items : moveItem(items, fromIndex, toIndex)
}

/**
 * Returns a list with one item replaced by the result of an update function. When the function
 * returns the item it was given, the original list is returned as it is.
 *
 * @param items The list to update. It is not modified.
 * @param id The ID of the item to update.
 * @param update Produces the new version of the item from the current one. It must not modify the item.
 * @param description What the items are, used in the error message.
 * @returns The updated list, or the original when nothing changes.
 * @throws {RangeError} If no item has that ID.
 */
export function updateById<T extends Identified>(
  items: T[],
  id: string,
  update: (item: T) => T,
  description: string,
): T[] {
  const index = requireIndexById(items, id, description)
  // The position was found above, so the assertion only satisfies noUncheckedIndexedAccess.
  const item = items[index] as T
  const updated = update(item)
  return updated === item ? items : replaceAt(items, index, updated)
}
