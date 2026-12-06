import { expect, test } from '@playwright/test'
import { PAGES, findViolations, startInTheme } from './support/a11y'

const THEMES = ['gothic', 'high-contrast'] as const

for (const theme of THEMES) {
  for (const { name, path } of PAGES) {
    test(`the ${name} page has no detectable violations in the ${theme} theme`, async ({
      page,
    }) => {
      await startInTheme(page, theme)
      await page.goto(path)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

      expect(await findViolations(page)).toEqual([])
    })
  }
}

for (const { name, path } of PAGES) {
  test(`the ${name} page has no detectable violations in forced-colours mode`, async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

    expect(await findViolations(page)).toEqual([])
  })
}

test('a page with a notice showing has no detectable violations', async ({ page }) => {
  await page.goto('/#/design')
  await page.keyboard.press('Alt+Shift+N')
  await expect(page.getByRole('region', { name: 'Notifications' })).toBeVisible()

  expect(await findViolations(page)).toEqual([])
})
