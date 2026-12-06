import { expect, test, type Locator, type Page } from '@playwright/test'
import { findViolations, startInTheme } from './support/a11y'
import { createDungeonAndStay } from './support/library'
import { expectCompleteTabWalk } from './support/keyboard'

/**
 * Finds a room's button on the map by its number.
 *
 * @param page The page.
 * @param number The room's number.
 * @returns The button.
 */
function room(page: Page, number: number): Locator {
  return page.getByRole('button', { name: new RegExp(`^Room ${number}:`) })
}

test('shows the first room as the selected entrance on a labelled map', async ({ page }) => {
  await page.goto('/')
  await createDungeonAndStay(page)

  await expect(page.getByRole('group', { name: 'Dungeon map' })).toBeVisible()
  await expect(room(page, 1)).toHaveAttribute('aria-current', 'true')
  await expect(room(page, 1)).toHaveAccessibleName(/Entrance\. No exits\./)
})

test('adds a room with Shift and an arrow key, selects it, and says so', async ({ page }) => {
  await page.goto('/')
  await createDungeonAndStay(page)

  await room(page, 1).focus()
  await page.keyboard.press('Shift+ArrowRight')

  await expect(room(page, 2)).toBeFocused()
  await expect(room(page, 2)).toHaveAttribute('aria-current', 'true')
  await expect(page.getByRole('status')).toContainText('Added room 2 to the east.')
  await expect(room(page, 1)).toHaveAccessibleName(/Exits: east\./)
})

test('adds a room from the plus buttons, which say what they will do', async ({ page }) => {
  await page.goto('/')
  await createDungeonAndStay(page)
  await room(page, 1).focus()
  await page.keyboard.press('Shift+ArrowRight')
  await expect(room(page, 2)).toBeFocused()

  await expect(page.getByRole('button', { name: 'Add room east of room 2' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Add room west of room 2' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Add room south of room 2' }).click()

  await expect(room(page, 3)).toBeFocused()
})

test('moves along passageways with the arrow keys, and says when there is none', async ({
  page,
}) => {
  await page.goto('/')
  await createDungeonAndStay(page)
  await room(page, 1).focus()
  await page.keyboard.press('Shift+ArrowRight')
  await page.keyboard.press('Shift+ArrowDown')
  await expect(room(page, 3)).toBeFocused()

  await page.keyboard.press('ArrowUp')
  await expect(room(page, 2)).toBeFocused()

  await page.keyboard.press('ArrowUp')
  await expect(page.getByRole('status')).toContainText('No passage to the north.')
  await expect(room(page, 2)).toBeFocused()

  await page.keyboard.press('Home')
  await expect(room(page, 1)).toBeFocused()
})

test('saves automatically, and keeps the rooms after a reload', async ({ page }) => {
  await page.goto('/')
  await createDungeonAndStay(page)
  await room(page, 1).focus()
  await page.keyboard.press('Shift+ArrowRight')

  await expect(page.getByText('Saved', { exact: true })).toBeVisible()
  await page.reload()

  await expect(page.getByRole('button', { name: /^Room \d+:/ })).toHaveCount(2)
})

test('undoes and redoes with the buttons and the keyboard, keeping focus on the map', async ({
  page,
}) => {
  await page.goto('/')
  await createDungeonAndStay(page)
  await room(page, 1).focus()
  await page.keyboard.press('Shift+ArrowRight')
  await expect(room(page, 2)).toBeFocused()

  await page.keyboard.press('Control+z')

  await expect(page.getByRole('button', { name: /^Room \d+:/ })).toHaveCount(1)
  await expect(room(page, 1)).toBeFocused()
  await expect(page.getByRole('status')).toContainText('Undid: Add room.')

  await page.keyboard.press('Control+Shift+z')

  await expect(page.getByRole('button', { name: /^Room \d+:/ })).toHaveCount(2)

  await page.getByRole('button', { name: /^Undo/ }).click()
  await expect(page.getByRole('button', { name: /^Room \d+:/ })).toHaveCount(1)
  await page.getByRole('button', { name: /^Redo/ }).click()
  await expect(page.getByRole('button', { name: /^Room \d+:/ })).toHaveCount(2)
})

test('deletes the selected room with a notice that undoes it, and protects the last room', async ({
  page,
}) => {
  await page.goto('/')
  await createDungeonAndStay(page)
  const deleteButton = page.getByRole('button', { name: /^Delete room/ })

  await expect(deleteButton).toHaveAttribute('aria-disabled', 'true')
  await deleteButton.click({ force: true })
  await expect(page.getByRole('status')).toContainText('A dungeon must keep at least one room.')

  await room(page, 1).focus()
  await page.keyboard.press('Shift+ArrowRight')
  await expect(room(page, 2)).toBeFocused()
  await deleteButton.click()

  const notices = page.getByRole('region', { name: 'Notifications' })
  await expect(notices).toContainText('Deleted room 2')
  await expect(page.getByRole('button', { name: /^Room \d+:/ })).toHaveCount(1)

  await notices.getByRole('button', { name: 'Undo' }).click()

  await expect(page.getByRole('button', { name: /^Room \d+:/ })).toHaveCount(2)
})

for (const theme of ['gothic', 'high-contrast'] as const) {
  test(`a map with several rooms has no detectable violations in the ${theme} theme`, async ({
    page,
  }) => {
    await startInTheme(page, theme)
    await page.goto('/')
    await createDungeonAndStay(page)
    await room(page, 1).focus()
    await page.keyboard.press('Shift+ArrowRight')
    await page.keyboard.press('Shift+ArrowDown')
    await expect(room(page, 3)).toBeFocused()

    expect(await findViolations(page)).toEqual([])
  })
}

test('a map has no detectable violations in forced-colours mode', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' })
  await page.goto('/')
  await createDungeonAndStay(page)

  expect(await findViolations(page)).toEqual([])
})

test('an open dungeon can be tabbed through in both directions, with a visible focus ring at every stop', async ({
  page,
}) => {
  await page.goto('/')
  await createDungeonAndStay(page)
  await room(page, 1).focus()
  await page.keyboard.press('Shift+ArrowRight')
  await expect(page.getByText('Saved', { exact: true })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(room(page, 2)).toBeVisible()

  await expectCompleteTabWalk(page)
})
