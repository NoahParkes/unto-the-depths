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

/**
 * Finds the group of controls for a feature or sign by its lettered heading.
 *
 * @param page The page.
 * @param heading The start of the heading, such as `A.` or `A. Detail`.
 * @returns The group.
 */
function entry(page: Page, heading: string): Locator {
  return page.getByRole('group', { name: new RegExp(`^${heading.replace('.', '\\.')}`) })
}

/**
 * Finds the panel that shows the selected room.
 *
 * @param page The page.
 * @returns The panel.
 */
function panel(page: Page): Locator {
  return page.getByTestId('room-panel')
}

/**
 * Adds a detail to the selected room and fills in its title and text.
 *
 * @param page The page.
 * @param letter The letter the new detail will have.
 * @param title Its title.
 * @param text Its text.
 */
async function addDetail(page: Page, letter: string, title: string, text = ''): Promise<void> {
  await page.getByRole('button', { name: 'Add detail', exact: true }).click()
  const group = entry(page, `${letter}. Detail`)
  await expect(group.getByLabel('Title')).toBeFocused()
  await group.getByLabel('Title').fill(title)
  if (text !== '') await group.getByLabel('Text').fill(text)
}

test('edits the room title, which appears in the heading and on the map, and is saved', async ({
  page,
}) => {
  await page.goto('/')
  await createDungeonAndStay(page)

  await panel(page).getByLabel('Title', { exact: true }).fill('Slimy Crossroads')
  await panel(page).getByLabel('Description').fill('A square chamber with a deep well.')

  await expect(
    panel(page).getByRole('heading', { level: 2, name: '1. Slimy Crossroads' }),
  ).toBeVisible()
  await expect(room(page, 1)).toHaveAccessibleName(/Slimy Crossroads/)
  await expect(page.getByText('Saved', { exact: true })).toBeVisible()
  await page.reload()

  await expect(panel(page).getByLabel('Title', { exact: true })).toHaveValue('Slimy Crossroads')
  await expect(panel(page).getByLabel('Description')).toHaveValue(
    'A square chamber with a deep well.',
  )
})

test('counts a run of typing as one undo step', async ({ page }) => {
  await page.goto('/')
  await createDungeonAndStay(page)

  await panel(page).getByLabel('Title', { exact: true }).pressSequentially('Cistern')
  await page.getByRole('button', { name: /^Undo/ }).click()

  await expect(panel(page).getByLabel('Title', { exact: true })).toHaveValue('')
  await expect(page.getByRole('status')).toContainText('Undid: Edit room title.')
})

test('leaves Ctrl+Z to the text field while typing', async ({ page }) => {
  await page.goto('/')
  await createDungeonAndStay(page)
  await panel(page).getByLabel('Title', { exact: true }).pressSequentially('Cistern')

  await page.keyboard.press('Control+z')

  await expect(page.getByRole('status')).not.toContainText('Undid')
})

test('shows features and signs as lettered text in the reader view, and remembers the view', async ({
  page,
}) => {
  await page.goto('/')
  await createDungeonAndStay(page)
  await addDetail(page, 'A', 'Iron door', 'Locked tight.')

  await page.getByRole('button', { name: 'Switch to reader view' }).click()

  await expect(panel(page)).toContainText('A. Iron door. Locked tight.')
  await expect(panel(page).getByLabel('Title')).toHaveCount(0)
  await expect(page.getByText('Saved', { exact: true })).toBeVisible()

  await page.reload()

  await expect(page.getByRole('button', { name: 'Switch to editor view' })).toBeVisible()
  await page.getByRole('button', { name: 'Switch to editor view' }).click()
  await expect(entry(page, 'A. Detail').getByLabel('Title')).toHaveValue('Iron door')
})

test('lists features in rule order: encounters, then room traps, then details', async ({
  page,
}) => {
  await page.goto('/')
  await createDungeonAndStay(page)
  await addDetail(page, 'A', 'Chest')

  await page.getByRole('button', { name: 'Add room trap', exact: true }).click()
  await page.getByRole('button', { name: 'Add encounter', exact: true }).click()

  await expect(panel(page).getByRole('heading', { level: 4 })).toHaveText([
    'A. Encounter',
    'B. Room Trap',
    'C. Detail',
  ])
})

test('moves a feature among details and removes one, keeping focus sensible', async ({ page }) => {
  await page.goto('/')
  await createDungeonAndStay(page)
  await addDetail(page, 'A', 'First')
  await addDetail(page, 'B', 'Second')

  await page.getByRole('button', { name: 'Move up: feature B' }).click()

  await expect(panel(page).getByRole('heading', { level: 4 })).toHaveText([
    'A. Detail',
    'B. Detail',
  ])
  await expect(entry(page, 'A. Detail').getByLabel('Title')).toHaveValue('Second')
  await expect(page.getByRole('button', { name: 'Move up: feature A' })).toBeFocused()
  await expect(page.getByRole('button', { name: 'Move up: feature A' })).toHaveAttribute(
    'aria-disabled',
    'true',
  )

  await page.getByRole('button', { name: 'Remove feature A' }).click()

  await expect(panel(page).getByRole('heading', { level: 4 })).toHaveCount(1)
  await expect(entry(page, 'A. Detail').getByLabel('Title')).toHaveValue('First')
  await expect(panel(page).getByRole('heading', { name: 'Features and signs' })).toBeFocused()
})

test('adds an item part with a treasure value, shown in the reader view', async ({ page }) => {
  await page.goto('/')
  await createDungeonAndStay(page)
  await addDetail(page, 'A', 'Chest')

  await page.getByRole('button', { name: 'Add item to feature A' }).click()
  const item = page.getByRole('group', { name: 'Item 1 of 1' })
  await expect(item.getByLabel('Name')).toBeFocused()
  await item.getByLabel('Name').fill('Gold ring')
  await item.getByLabel('Treasure value').fill('3')
  await page.keyboard.press('Tab')

  await page.getByRole('button', { name: 'Switch to reader view' }).click()

  await expect(panel(page)).toContainText('Gold ring, value 3')
})

test('writes a sign for a connected room', async ({ page }) => {
  await page.goto('/')
  await createDungeonAndStay(page)
  await room(page, 1).focus()
  await page.keyboard.press('Shift+ArrowRight')
  await page.keyboard.press('ArrowLeft')
  await expect(room(page, 1)).toBeFocused()

  const sign = entry(page, 'A. Sign: East')
  await sign.getByLabel('Text').fill('A smell of incense.')
  await sign.getByLabel('Hints at an encounter').check()
  await page.getByRole('button', { name: 'Switch to reader view' }).click()

  await expect(panel(page)).toContainText('A. Sign: East. A smell of incense. Leads to room 2.')
  await expect(panel(page)).toContainText('Hints: encounter.')
})

test('changes the room number, swapping places, and says when the entrance changes', async ({
  page,
}) => {
  await page.goto('/')
  await createDungeonAndStay(page)
  await room(page, 1).focus()
  await page.keyboard.press('Shift+ArrowRight')
  await expect(room(page, 2)).toBeFocused()

  await panel(page).getByLabel('Room number').fill('1')
  await page.keyboard.press('Tab')

  await expect(page.getByRole('region', { name: 'Notifications' })).toContainText(
    'is now the entrance',
  )
  await expect(panel(page).getByRole('heading', { level: 2, name: /^1\./ })).toBeVisible()
})

for (const theme of ['gothic', 'high-contrast'] as const) {
  test(`the panel with features and signs has no detectable violations in the ${theme} theme`, async ({
    page,
  }) => {
    await startInTheme(page, theme)
    await page.goto('/')
    await createDungeonAndStay(page)
    await room(page, 1).focus()
    await page.keyboard.press('Shift+ArrowRight')
    await page.keyboard.press('ArrowLeft')
    await addDetail(page, 'A', 'Iron door', 'Locked tight.')
    await page.getByRole('button', { name: 'Add item to feature A' }).click()

    expect(await findViolations(page)).toEqual([])
  })
}

test('the reader view has no detectable violations', async ({ page }) => {
  await page.goto('/')
  await createDungeonAndStay(page)
  await addDetail(page, 'A', 'Iron door', 'Locked tight.')
  await page.getByRole('button', { name: 'Switch to reader view' }).click()

  expect(await findViolations(page)).toEqual([])
})

test('the editor with features can be tabbed through in both directions, with a visible focus ring at every stop', async ({
  page,
}) => {
  await page.goto('/')
  await createDungeonAndStay(page)
  await addDetail(page, 'A', 'Iron door', 'Locked tight.')
  await page.getByRole('button', { name: 'Add item to feature A' }).click()
  await expect(page.getByText('Saved', { exact: true })).toBeVisible()
  await page.reload()
  await expect(entry(page, 'A. Detail')).toBeVisible()

  await expectCompleteTabWalk(page)
})
