import { expect, test } from '@playwright/test'
import { findViolations, startInTheme } from './support/a11y'
import { copyEchoingCistern, goToLibrary } from './support/library'

test('lists the Echoing Cistern with its credit, and copying it opens a twelve-room dungeon', async ({
  page,
}) => {
  await page.goto('/#/templates')

  await expect(page.getByRole('heading', { level: 2, name: 'Echoing Cistern' })).toBeVisible()
  await expect(page.getByText(/Based on the Trespasser/)).toBeVisible()
  await page.getByRole('button', { name: 'Copy to my library: Echoing Cistern' }).click()

  await expect(page).toHaveURL(/#\/d\/[0-9a-f-]{36}$/)
  await expect(
    page.getByRole('heading', { level: 1, name: 'Echoing Cistern', exact: true }),
  ).toBeFocused()
  await expect(page.getByRole('button', { name: /^Room \d+:/ })).toHaveCount(12)
})

test('copies are independent, each with its own IDs', async ({ page }) => {
  await copyEchoingCistern(page)
  await goToLibrary(page)
  await page
    .getByRole('navigation', { name: 'Main' })
    .getByRole('link', { name: 'Examples' })
    .click()
  await page.getByRole('button', { name: 'Copy to my library: Echoing Cistern' }).click()
  await expect(page).toHaveURL(/#\/d\//)
  await goToLibrary(page)

  await expect(page.getByRole('link', { name: 'Echoing Cistern', exact: true })).toHaveCount(2)
})

for (const theme of ['gothic', 'high-contrast'] as const) {
  test(`the loaded examples page has no detectable violations in the ${theme} theme`, async ({
    page,
  }) => {
    await startInTheme(page, theme)
    await page.goto('/#/templates')
    await expect(page.getByRole('heading', { level: 2, name: 'Echoing Cistern' })).toBeVisible()

    expect(await findViolations(page)).toEqual([])
  })
}
