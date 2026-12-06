import { expect, test } from '@playwright/test'
import { createDungeon, renameDungeon } from './support/library'

test('starts empty, then creates a dungeon that opens in the editor', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText('You have no dungeons yet.')).toBeVisible()

  await page.getByRole('button', { name: 'New dungeon' }).click()

  await expect(page).toHaveURL(/#\/d\/[0-9a-f-]{36}$/)
  await expect(
    page.getByRole('heading', { level: 1, name: 'Untitled dungeon', exact: true }),
  ).toBeFocused()

  await page
    .getByRole('navigation', { name: 'Main' })
    .getByRole('link', { name: 'Library' })
    .click()

  await expect(page.getByRole('link', { name: 'Untitled dungeon' })).toBeVisible()
  await expect(page.getByText(/1 room/)).toBeVisible()
})

test('renames a dungeon through the dialog, and returns focus to the button that opened it', async ({
  page,
}) => {
  await page.goto('/')
  await createDungeon(page)

  await page.getByRole('button', { name: 'Rename: Untitled dungeon' }).click()
  const dialog = page.getByRole('dialog', { name: 'Rename dungeon' })
  await expect(dialog.getByLabel('Title')).toBeFocused()
  await dialog.getByLabel('Title').fill('Echoing Cistern')
  await page.keyboard.press('Enter')

  await expect(dialog).toBeHidden()
  await expect(page.getByRole('link', { name: 'Echoing Cistern' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Rename: Echoing Cistern' })).toBeFocused()
  await expect(page.getByRole('region', { name: 'Notifications' })).toContainText(
    'Renamed to "Echoing Cistern".',
  )
})

test('closes the rename dialog with Escape, changing nothing and returning focus', async ({
  page,
}) => {
  await page.goto('/')
  await createDungeon(page)

  await page.getByRole('button', { name: 'Rename: Untitled dungeon' }).click()
  await page.getByRole('dialog', { name: 'Rename dungeon' }).getByLabel('Title').fill('Nope')
  await page.keyboard.press('Escape')

  await expect(page.getByRole('dialog', { name: 'Rename dungeon' })).toBeHidden()
  await expect(page.getByRole('link', { name: 'Untitled dungeon' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Rename: Untitled dungeon' })).toBeFocused()
})

test('duplicates a dungeon', async ({ page }) => {
  await page.goto('/')
  await createDungeon(page)
  await renameDungeon(page, 'Untitled dungeon', 'Echoing Cistern')

  await page.getByRole('button', { name: 'Duplicate: Echoing Cistern' }).click()

  await expect(page.getByRole('link', { name: 'Echoing Cistern (copy)' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Echoing Cistern', exact: true })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Notifications' })).toContainText(
    'Duplicated "Echoing Cistern".',
  )
})

test('moves a dungeon to the trash, undoes that, and restores it from the trash', async ({
  page,
}) => {
  await page.goto('/')
  await createDungeon(page)

  await page.getByRole('button', { name: 'Move to trash: Untitled dungeon' }).click()

  const notices = page.getByRole('region', { name: 'Notifications' })
  await expect(notices).toContainText('Moved "Untitled dungeon" to the trash.')
  await expect(page.getByText('You have no dungeons yet.')).toBeVisible()
  await expect(page.getByText('Trash (1)')).toBeVisible()

  await notices.getByRole('button', { name: 'Undo' }).click()

  await expect(page.getByRole('link', { name: 'Untitled dungeon' })).toBeVisible()
  await expect(page.getByText('Trash (0)')).toBeVisible()

  await page.getByRole('button', { name: 'Move to trash: Untitled dungeon' }).click()
  await page.getByText('Trash (1)').click()
  await page.getByRole('button', { name: 'Restore: Untitled dungeon' }).click()

  await expect(page.getByRole('link', { name: 'Untitled dungeon' })).toBeVisible()
  await expect(page.getByText('Trash (0)')).toBeVisible()
})

test('deletes permanently only after confirmation, and keeps the dungeon on cancel', async ({
  page,
}) => {
  await page.goto('/')
  await createDungeon(page)
  await page.getByRole('button', { name: 'Move to trash: Untitled dungeon' }).click()
  await page.getByText('Trash (1)').click()

  await page.getByRole('button', { name: 'Delete permanently: Untitled dungeon' }).click()
  const dialog = page.getByRole('dialog', { name: 'Delete permanently?' })
  await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused()
  await dialog.getByRole('button', { name: 'Cancel' }).click()

  await expect(dialog).toBeHidden()
  await expect(page.getByText('Trash (1)')).toBeVisible()

  await page.getByRole('button', { name: 'Delete permanently: Untitled dungeon' }).click()
  await dialog.getByRole('button', { name: 'Delete permanently' }).click()

  await expect(page.getByText('Trash (0)')).toBeVisible()
  await expect(page.getByRole('region', { name: 'Notifications' })).toContainText(
    'Deleted "Untitled dungeon" permanently.',
  )
})

test('keeps dungeons after the page is reloaded', async ({ page }) => {
  await page.goto('/')
  await createDungeon(page)
  await renameDungeon(page, 'Untitled dungeon', 'Echoing Cistern')

  await page.reload()

  await expect(page.getByRole('link', { name: 'Echoing Cistern' })).toBeVisible()
})

test('explains plainly when the browser will not open its storage, and offers to try again', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'indexedDB', {
      get() {
        throw new DOMException('Storage is blocked', 'SecurityError')
      },
    })
  })
  await page.goto('/')

  await expect(page.getByRole('heading', { name: 'The library could not be opened' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible()
})
