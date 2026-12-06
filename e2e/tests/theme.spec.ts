import { expect, test } from '@playwright/test'

test('starts in the gothic theme with its tokens applied', async ({ page }) => {
  await page.goto('/#/settings')

  await expect(page.locator('html')).toHaveAttribute('data-theme', 'gothic')
  const applied = await page.evaluate(() => ({
    surfaceToken: getComputedStyle(document.documentElement)
      .getPropertyValue('--color-surface')
      .trim(),
    background: getComputedStyle(document.body).backgroundColor,
    text: getComputedStyle(document.body).color,
  }))
  expect(applied).toEqual({
    surfaceToken: '#14110f',
    background: 'rgb(20, 17, 15)',
    text: 'rgb(232, 223, 207)',
  })
})

test('switches to the high-contrast theme from the theme selector', async ({ page }) => {
  await page.goto('/#/settings')

  await page.getByLabel('Theme', { exact: true }).selectOption('high-contrast')

  await expect(page.locator('html')).toHaveAttribute('data-theme', 'high-contrast')
  const applied = await page.evaluate(() => ({
    background: getComputedStyle(document.body).backgroundColor,
    text: getComputedStyle(document.body).color,
  }))
  expect(applied).toEqual({ background: 'rgb(0, 0, 0)', text: 'rgb(255, 255, 255)' })
})
