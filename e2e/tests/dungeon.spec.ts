import { expect, test } from '@playwright/test'
import { findViolations, startInTheme } from './support/a11y'
import { createDungeonAndStay } from './support/library'
import { expectCompleteTabWalk } from './support/keyboard'
import { addDetail, entry, openDetails, panel } from './support/panel'

test('edits the dungeon title, which updates the page heading live and is saved', async ({
  page,
}) => {
  await page.goto('/')
  await createDungeonAndStay(page)
  await openDetails(page)

  await page.getByLabel('Dungeon title').fill('Echoing Cistern')

  await expect(page.getByRole('heading', { level: 1, name: 'Echoing Cistern' })).toBeVisible()
  await expect(page.getByText('Saved', { exact: true })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { level: 1, name: 'Echoing Cistern' })).toBeVisible()
})

test('keeps the overview after a reload', async ({ page }) => {
  await page.goto('/')
  await createDungeonAndStay(page)
  await openDetails(page)

  await page.getByLabel('Premise').fill('A ship drifts towards a pipe.')
  await page.getByLabel('Adapting this dungeon').fill('Make it a tainted spring.')
  await expect(page.getByText('Saved', { exact: true })).toBeVisible()
  await page.reload()
  await openDetails(page)

  await expect(page.getByLabel('Premise')).toHaveValue('A ship drifts towards a pipe.')
  await expect(page.getByLabel('Adapting this dungeon')).toHaveValue('Make it a tainted spring.')
})

test('adds, moves and removes special rules, keeping focus sensible', async ({ page }) => {
  await page.goto('/')
  await createDungeonAndStay(page)
  await openDetails(page)

  await page.getByRole('button', { name: 'Add special rule' }).click()
  await expect(
    page.getByRole('group', { name: 'Special rule 1 of 1' }).getByLabel('Title'),
  ).toBeFocused()
  await page.keyboard.type('The Rats Guide It')
  await page.getByRole('button', { name: 'Add special rule' }).click()
  await page.keyboard.type('Prison Ship Crewmates')

  await page.getByRole('button', { name: 'Move up: special rule 2' }).click()

  await expect(
    page.getByRole('group', { name: 'Special rule 1 of 2' }).getByLabel('Title'),
  ).toHaveValue('Prison Ship Crewmates')
  await expect(page.getByRole('button', { name: 'Move up: special rule 1' })).toBeFocused()

  await page.getByRole('button', { name: 'Remove special rule 1' }).click()

  await expect(page.getByRole('group', { name: /^Special rule/ })).toHaveCount(1)
  await expect(page.getByRole('heading', { name: 'Special rules' })).toBeFocused()
})

test('changes the hostility tier, and checks then use its default target number', async ({
  page,
}) => {
  await page.goto('/')
  await createDungeonAndStay(page)
  await openDetails(page)

  await page
    .getByLabel('Hostility tier')
    .selectOption({ label: 'Tier 0 (First Day): default target number 10' })

  await expect(page.getByRole('status')).toContainText('Default target number 10.')
  await addDetail(page, 'A', 'Iron door')
  await page.getByRole('button', { name: 'Add check to feature A' }).click()
  await expect(page.getByLabel('Target number (default 10)')).toBeVisible()
})

test('edits a check, which reads in the standard form and shows its target in the reader view', async ({
  page,
}) => {
  await page.goto('/')
  await createDungeonAndStay(page)
  await addDetail(page, 'A', 'Iron door')

  await page.getByRole('button', { name: 'Add check to feature A' }).click()
  const check = page.getByRole('group', { name: 'Check 1 of 1' })
  await expect(check.getByLabel('Ability')).toBeFocused()
  await check.getByLabel('Ability').selectOption('AGILITY')
  await check.getByLabel('Skill (optional)').fill('ACROBATICS')
  await check.getByLabel('Skill (optional)').press('Tab')
  await check.getByLabel(/^Target number/).fill('14')
  await check.getByLabel(/^Target number/).press('Tab')
  await check.getByLabel('Tags').fill('SLOW, LOUD')
  await check.getByLabel('Tags').press('Tab')

  await expect(check.getByText('AGILITY | ACROBATICS 14 | SLOW | LOUD')).toBeVisible()
  await expect(check.getByLabel('Tags')).toHaveValue('SLOW, LOUD')

  await page.getByRole('button', { name: 'Switch to reader view' }).click()
  await expect(panel(page)).toContainText('Check: AGILITY | ACROBATICS 14 | SLOW | LOUD')
})

test('attaches a check to a trigger and removes it again', async ({ page }) => {
  await page.goto('/')
  await createDungeonAndStay(page)
  await addDetail(page, 'A', 'Iron door')
  await page.getByRole('button', { name: 'Add trigger to feature A' }).click()

  await page.getByRole('button', { name: /^Add a check to Trigger 1 of 1/ }).click()
  await expect(page.getByRole('group', { name: 'Check' })).toBeVisible()

  await page.getByRole('button', { name: /^Remove check from Trigger 1 of 1/ }).click()

  await expect(page.getByRole('group', { name: 'Check' })).toHaveCount(0)
})

test('adds a creature to an encounter with a count, and shows it in the reader view', async ({
  page,
}) => {
  await page.goto('/')
  await createDungeonAndStay(page)
  await page.getByRole('button', { name: 'Add encounter', exact: true }).click()
  const encounter = entry(page, 'A. Encounter')

  await encounter.getByRole('button', { name: 'Add creature' }).click()
  await expect(page.getByRole('status')).toContainText('Enter a creature name first.')
  await encounter.getByLabel('New creature name').fill('Sickly Crocodile')
  await encounter.getByRole('button', { name: 'Add creature' }).click()

  const row = encounter.getByRole('group', { name: 'Creature 1: Sickly Crocodile' })
  await expect(row.getByLabel('Name')).toBeFocused()
  await row.getByLabel('Count (optional)').fill('2')
  await row.getByLabel('Count (optional)').press('Tab')
  await page.getByRole('button', { name: 'Switch to reader view' }).click()

  await expect(panel(page)).toContainText('Creatures: 2 × Sickly Crocodile.')
})

test('refuses an empty creature name and puts the old name back', async ({ page }) => {
  await page.goto('/')
  await createDungeonAndStay(page)
  await page.getByRole('button', { name: 'Add encounter', exact: true }).click()
  const encounter = entry(page, 'A. Encounter')
  await encounter.getByLabel('New creature name').fill('Rat')
  await encounter.getByRole('button', { name: 'Add creature' }).click()
  const row = encounter.getByRole('group', { name: 'Creature 1: Rat' })

  await row.getByLabel('Name').fill('')
  await row.getByLabel('Name').press('Tab')

  await expect(row.getByLabel('Name')).toHaveValue('Rat')
  await expect(page.getByRole('status')).toContainText('A creature needs a name.')
})

test('shows the dungeon details as plain text in the reader view', async ({ page }) => {
  await page.goto('/')
  await createDungeonAndStay(page)
  await openDetails(page)
  await page.getByLabel('Premise').fill('A ship drifts towards a pipe.')

  await page.getByRole('button', { name: 'Switch to reader view' }).click()

  await expect(page.getByText('A ship drifts towards a pipe.')).toBeVisible()
  await expect(page.getByLabel('Premise')).toHaveCount(0)
})

for (const theme of ['gothic', 'high-contrast'] as const) {
  test(`the full editor has no detectable violations in the ${theme} theme`, async ({ page }) => {
    await startInTheme(page, theme)
    await page.goto('/')
    await createDungeonAndStay(page)
    await openDetails(page)
    await page.getByRole('button', { name: 'Add special rule' }).click()
    await page.getByRole('button', { name: 'Add encounter', exact: true }).click()
    await entry(page, 'A. Encounter').getByLabel('New creature name').fill('Rat')
    await entry(page, 'A. Encounter').getByRole('button', { name: 'Add creature' }).click()
    await addDetail(page, 'B', 'Iron door')
    await page.getByRole('button', { name: 'Add check to feature B' }).click()
    await page.getByRole('button', { name: 'Add trigger to feature B' }).click()

    expect(await findViolations(page)).toEqual([])
  })
}

test('the full editor can be tabbed through in both directions, with a visible focus ring at every stop', async ({
  page,
}) => {
  await page.goto('/')
  await createDungeonAndStay(page)
  await openDetails(page)
  await page.getByRole('button', { name: 'Add special rule' }).click()
  await addDetail(page, 'A', 'Iron door')
  await page.getByRole('button', { name: 'Add check to feature A' }).click()
  await expect(page.getByText('Saved', { exact: true })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await openDetails(page)

  await expectCompleteTabWalk(page)
})
