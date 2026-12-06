import { expect, test } from '@playwright/test'

test('remembers the chosen theme after the page is reloaded', async ({ page }) => {
  await page.goto('/#/settings')
  await page.getByLabel('Theme', { exact: true }).selectOption('high-contrast')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'high-contrast')

  await page.reload()

  await expect(page.locator('html')).toHaveAttribute('data-theme', 'high-contrast')
  await expect(page.getByLabel('Theme', { exact: true })).toHaveValue('high-contrast')
})

test('uses the stored theme from the very first paint', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('unto-the-depths:settings', JSON.stringify({ theme: 'high-contrast' }))
  })
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'high-contrast')
})

test('follows the system contrast setting while the theme is automatic', async ({ page }) => {
  await page.emulateMedia({ contrast: 'more' })
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'high-contrast')

  await page.emulateMedia({ contrast: 'no-preference' })
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'gothic')
})

test('announces messages through the live region', async ({ page }) => {
  await page.goto('/#/design')

  await page.getByRole('button', { name: 'Announce something' }).click()

  await expect(page.getByRole('status')).toHaveText('Saved.')
})

test('shows a notice with an Undo action, announces it, and removes it when the action runs', async ({
  page,
}) => {
  await page.goto('/#/design')

  await page.getByRole('button', { name: /Show a notice with Undo/ }).click()

  const notices = page.getByRole('region', { name: 'Notifications' })
  await expect(notices).toContainText('The entrance is now room 3.')
  await expect(page.getByRole('status')).toHaveText('The entrance is now room 3.')

  await notices.getByRole('button', { name: 'Undo' }).click()

  await expect(notices).toHaveCount(0)
  await expect(page.getByRole('status')).toContainText('Undone. The entrance is room 1 again.')
})

test('lets a notice be dismissed, and opens one from its keyboard shortcut', async ({ page }) => {
  await page.goto('/#/design')

  await page.keyboard.press('Alt+Shift+N')

  const notices = page.getByRole('region', { name: 'Notifications' })
  await expect(notices).toContainText('The entrance is now room 3.')

  await notices.getByRole('button', { name: 'Dismiss notification' }).click()
  await expect(notices).toHaveCount(0)
})
