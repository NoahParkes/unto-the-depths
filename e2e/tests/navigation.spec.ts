import { expect, test } from '@playwright/test'

test('has a banner, a main navigation and a main landmark', async ({ page }) => {
  await page.goto('/')

  await expect(page.getByRole('banner')).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible()
  await expect(page.getByRole('main')).toBeVisible()
})

test('lets the skip link move focus to the main content without changing the address', async ({
  page,
}) => {
  await page.goto('/')

  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Skip to main content' })).toBeFocused()

  await page.keyboard.press('Enter')

  await expect(page.getByRole('main')).toBeFocused()
  expect(new URL(page.url()).hash).toBe('')
})

test('moves between pages with the navigation links, updating the title, heading, current marker and focus', async ({
  page,
}) => {
  await page.goto('/')
  const nav = page.getByRole('navigation', { name: 'Main' })

  await nav.getByRole('link', { name: 'Settings' }).click()

  await expect(page).toHaveURL(/#\/settings$/)
  await expect(page).toHaveTitle('Settings | Unto the Depths')
  await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeFocused()
  await expect(nav.getByRole('link', { name: 'Settings' })).toHaveAttribute('aria-current', 'page')
  await expect(nav.getByRole('link', { name: 'Library' })).not.toHaveAttribute(
    'aria-current',
    'page',
  )

  await nav.getByRole('link', { name: 'Examples' }).click()

  await expect(page).toHaveTitle('Example dungeons | Unto the Depths')
  await expect(page.getByRole('heading', { level: 1, name: 'Example dungeons' })).toBeFocused()

  await page.goBack()

  await expect(page).toHaveTitle('Settings | Unto the Depths')
  await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeFocused()
})

test('does not move focus when the page first loads', async ({ page }) => {
  await page.goto('/#/settings')

  const focused = await page.evaluate(() => document.activeElement?.tagName)

  expect(focused).toBe('BODY')
})

test('shows a not found page for an unknown address, with a way back', async ({ page }) => {
  await page.goto('/#/nope')

  await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible()
  await expect(page).toHaveTitle('Page not found | Unto the Depths')

  await page.getByRole('link', { name: 'Back to the library' }).click()

  await expect(page.getByRole('heading', { level: 1, name: 'Library' })).toBeFocused()
})

test('says plainly when a dungeon does not exist, keeps the Library link marked as current, and offers a way back', async ({
  page,
}) => {
  await page.goto('/#/d/does-not-exist/r/r1')

  await expect(page.getByRole('heading', { level: 1, name: 'Dungeon not found' })).toBeVisible()
  await expect(
    page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Library' }),
  ).toHaveAttribute('aria-current', 'page')

  await page.getByRole('link', { name: 'Back to the library' }).click()

  await expect(page.getByRole('heading', { level: 1, name: 'Library' })).toBeFocused()
})
