import { expect, type Page } from '@playwright/test'

/**
 * Creates a dungeon from the library page, which opens it in the editor, and stays there.
 *
 * @param page The page, which must be showing the library.
 * @returns The address of the new dungeon's editor page.
 */
export async function createDungeonAndStay(page: Page): Promise<string> {
  await page.getByRole('button', { name: 'New dungeon' }).click()
  await expect(page).toHaveURL(/#\/d\//)
  await expect(
    page.getByRole('heading', { level: 1, name: 'Untitled dungeon', exact: true }),
  ).toBeFocused()
  return page.url()
}

/**
 * Creates a dungeon from the library page, which opens it in the editor, and then returns to the library.
 *
 * @param page The page, which must be showing the library.
 */
export async function createDungeon(page: Page): Promise<void> {
  await createDungeonAndStay(page)
  await page
    .getByRole('navigation', { name: 'Main' })
    .getByRole('link', { name: 'Library' })
    .click()
  await expect(page.getByRole('heading', { level: 1, name: 'Library' })).toBeFocused()
}

/**
 * Renames a dungeon through the rename dialog.
 *
 * @param page The page, which must be showing the library.
 * @param from The dungeon's current name.
 * @param to The new name.
 */
export async function renameDungeon(page: Page, from: string, to: string): Promise<void> {
  await page.getByRole('button', { name: `Rename: ${from}` }).click()
  await page.getByRole('dialog', { name: 'Rename dungeon' }).getByLabel('Title').fill(to)
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog', { name: 'Rename dungeon' })).toBeHidden()
  await expect(page.getByRole('link', { name: to, exact: true })).toBeVisible()
}
