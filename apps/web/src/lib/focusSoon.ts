import { tick } from 'svelte'

/**
 * Puts keyboard focus on an element once the page has finished updating, which is needed when the
 * element was only just created or moved.
 *
 * @param elementId The element's ID.
 * @returns A promise that resolves after the attempt.
 */
export async function focusSoon(elementId: string): Promise<void> {
  await tick()
  document.getElementById(elementId)?.focus()
}
