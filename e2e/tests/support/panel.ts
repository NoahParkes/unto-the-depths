import { expect, type Locator, type Page } from '@playwright/test'

/**
 * Finds a room's button on the map by its number.
 *
 * @param page The page.
 * @param number The room's number.
 * @returns The button.
 */
export function room(page: Page, number: number): Locator {
  return page.getByRole('button', { name: new RegExp(`^Room ${number}:`) })
}

/**
 * Finds the group of controls for a feature or sign by its lettered heading.
 *
 * @param page The page.
 * @param heading The start of the heading, such as `A.` or `A. Detail`.
 * @returns The group.
 */
export function entry(page: Page, heading: string): Locator {
  return page.getByRole('group', { name: new RegExp(`^${heading.replace('.', '\\.')}`) })
}

/**
 * Finds the panel that shows the selected room.
 *
 * @param page The page.
 * @returns The panel.
 */
export function panel(page: Page): Locator {
  return page.getByTestId('room-panel')
}

/**
 * Adds a detail to the selected room and fills in its title.
 *
 * @param page The page.
 * @param letter The letter the new detail will have.
 * @param title Its title.
 */
export async function addDetail(page: Page, letter: string, title: string): Promise<void> {
  await page.getByRole('button', { name: 'Add detail', exact: true }).click()
  const group = entry(page, `${letter}. Detail`)
  await expect(group.getByLabel('Title')).toBeFocused()
  await group.getByLabel('Title').fill(title)
}

/**
 * Opens the dungeon details section.
 *
 * @param page The page.
 */
export async function openDetails(page: Page): Promise<void> {
  await page.locator('summary', { hasText: 'Dungeon details' }).click()
  await expect(page.getByLabel('Dungeon title')).toBeVisible()
}
