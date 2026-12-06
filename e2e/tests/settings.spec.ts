import { expect, test } from '@playwright/test'

test('saves a toggle, keeps it after a reload, and resets everything', async ({ page }) => {
  await page.goto('/#/settings')
  await expect(page.getByLabel('Show hints and guides')).toBeChecked()

  await page.getByLabel('Show hints and guides').uncheck()
  await page.reload()
  await expect(page.getByLabel('Show hints and guides')).not.toBeChecked()

  await page.getByRole('button', { name: 'Reset all settings' }).click()

  await expect(page.getByLabel('Show hints and guides')).toBeChecked()
  await expect(page.getByRole('region', { name: 'Notifications' })).toContainText(
    'Settings reset to defaults.',
  )
})

test('warns when the browser blocks storage, and still works for the session', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('blocked', 'SecurityError')
      },
    })
  })
  await page.goto('/#/settings')

  await expect(page.getByText(/Your browser is blocking storage/)).toBeVisible()

  await page.getByLabel('Show hints and guides').uncheck()
  await expect(page.getByLabel('Show hints and guides')).not.toBeChecked()
})
