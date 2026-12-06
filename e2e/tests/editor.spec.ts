import { expect, test } from '@playwright/test'
import { findViolations, startInTheme } from './support/a11y'
import { createDungeon, createDungeonAndStay, renameDungeon } from './support/library'

test('opens a dungeon from the library, showing its name and size', async ({ page }) => {
  await page.goto('/')
  await createDungeon(page)
  await renameDungeon(page, 'Untitled dungeon', 'Echoing Cistern')

  await page.getByRole('link', { name: 'Echoing Cistern' }).click()

  await expect(
    page.getByRole('heading', { level: 1, name: 'Echoing Cistern', exact: true }),
  ).toBeFocused()
  await expect(page.getByRole('main')).toContainText('1 room')
  await expect(page.getByRole('status')).toContainText('Opened Echoing Cistern.')
})

test('opens a dungeon straight from its address after a reload', async ({ page }) => {
  await page.goto('/')
  await createDungeonAndStay(page)

  await page.reload()

  await expect(
    page.getByRole('heading', { level: 1, name: 'Untitled dungeon', exact: true }),
  ).toBeVisible()
})

test('offers to restore a dungeon that is in the trash, and opens it once restored', async ({
  page,
}) => {
  await page.goto('/')
  const address = await createDungeonAndStay(page)
  await page
    .getByRole('navigation', { name: 'Main' })
    .getByRole('link', { name: 'Library' })
    .click()
  await page.getByRole('button', { name: 'Move to trash: Untitled dungeon' }).click()
  await expect(page.getByText('You have no dungeons yet.')).toBeVisible()

  await page.goto(address)

  await expect(
    page.getByRole('heading', { level: 1, name: 'Untitled dungeon (in the trash)' }),
  ).toBeVisible()

  await page.getByRole('button', { name: 'Restore' }).click()

  await expect(
    page.getByRole('heading', { level: 1, name: 'Untitled dungeon', exact: true }),
  ).toBeVisible()
  await expect(page.getByRole('region', { name: 'Notifications' })).toContainText(
    'Restored "Untitled dungeon".',
  )
})

for (const theme of ['gothic', 'high-contrast'] as const) {
  test(`an open dungeon has no detectable violations in the ${theme} theme`, async ({ page }) => {
    await startInTheme(page, theme)
    await page.goto('/')
    await createDungeonAndStay(page)

    expect(await findViolations(page)).toEqual([])
  })
}

test('a dungeon in the trash has no detectable violations', async ({ page }) => {
  await page.goto('/')
  const address = await createDungeonAndStay(page)
  await page
    .getByRole('navigation', { name: 'Main' })
    .getByRole('link', { name: 'Library' })
    .click()
  await page.getByRole('button', { name: 'Move to trash: Untitled dungeon' }).click()
  await page.goto(address)
  await expect(page.getByRole('button', { name: 'Restore' })).toBeVisible()

  expect(await findViolations(page)).toEqual([])
})
