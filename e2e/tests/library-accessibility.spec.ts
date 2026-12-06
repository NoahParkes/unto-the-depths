import { expect, test, type Page } from '@playwright/test'
import { findViolations, startInTheme } from './support/a11y'
import { createDungeon, renameDungeon } from './support/library'

/**
 * Builds a library with two dungeons in use and one in the trash, with the trash open.
 *
 * @param page The page, which must be showing the library.
 */
async function seedLibrary(page: Page): Promise<void> {
  await createDungeon(page)
  await renameDungeon(page, 'Untitled dungeon', 'Echoing Cistern')
  await createDungeon(page)
  await renameDungeon(page, 'Untitled dungeon', 'Sunken Crypt')
  await createDungeon(page)
  await page.getByRole('button', { name: 'Move to trash: Untitled dungeon' }).click()
  await page.getByText('Trash (1)').click()
  await expect(page.getByRole('button', { name: 'Restore: Untitled dungeon' })).toBeVisible()
}

for (const theme of ['gothic', 'high-contrast'] as const) {
  test(`a library with dungeons and an open trash has no detectable violations in the ${theme} theme`, async ({
    page,
  }) => {
    await startInTheme(page, theme)
    await page.goto('/')
    await seedLibrary(page)

    expect(await findViolations(page)).toEqual([])
  })
}

test('the rename dialog has no detectable violations', async ({ page }) => {
  await page.goto('/')
  await createDungeon(page)
  await page.getByRole('button', { name: 'Rename: Untitled dungeon' }).click()
  await expect(page.getByRole('dialog', { name: 'Rename dungeon' })).toBeVisible()

  expect(await findViolations(page)).toEqual([])
})

test('the delete confirmation has no detectable violations', async ({ page }) => {
  await page.goto('/')
  await createDungeon(page)
  await page.getByRole('button', { name: 'Move to trash: Untitled dungeon' }).click()
  await page.getByText('Trash (1)').click()
  await page.getByRole('button', { name: 'Delete permanently: Untitled dungeon' }).click()
  await expect(page.getByRole('dialog', { name: 'Delete permanently?' })).toBeVisible()

  expect(await findViolations(page)).toEqual([])
})

test('the library that could not be opened has no detectable violations', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'indexedDB', {
      get() {
        throw new DOMException('Storage is blocked', 'SecurityError')
      },
    })
  })
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'The library could not be opened' })).toBeVisible()

  expect(await findViolations(page)).toEqual([])
})
