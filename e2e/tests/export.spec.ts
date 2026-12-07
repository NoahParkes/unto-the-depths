import { readFile } from 'node:fs/promises'
import { expect, test, type Download } from '@playwright/test'
import { findViolations, startInTheme } from './support/a11y'
import { copyEchoingCistern, goToLibrary } from './support/library'

/**
 * Reads the contents of a download.
 *
 * @param download The download.
 * @returns Its bytes.
 */
async function bytesOf(download: Download): Promise<Buffer> {
  return readFile(await download.path())
}

test('exports the open dungeon as a bundle, which is a zip file', async ({ page }) => {
  await copyEchoingCistern(page)

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Export as bundle (.zip)' }).click(),
  ])

  expect(download.suggestedFilename()).toBe('Echoing Cistern.zip')
  const bytes = await bytesOf(download)
  expect([bytes[0], bytes[1]]).toEqual([0x50, 0x4b])
  await expect(page.getByRole('region', { name: 'Notifications' })).toContainText(
    'Exported Echoing Cistern.zip.',
  )
})

test('exports the open dungeon as Markdown in the printed order', async ({ page }) => {
  await copyEchoingCistern(page)

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Export as Markdown (.md)' }).click(),
  ])

  expect(download.suggestedFilename()).toBe('Echoing Cistern.md')
  const text = (await bytesOf(download)).toString('utf8')
  expect(text.startsWith('# Echoing Cistern\n')).toBe(true)
  expect(text).toContain('### 1. Slimy Crossroads (D,T)')
  expect(text).toContain('### 12. Echoing Cistern (E)')
})

test('backs up the library, then restores the dungeon after it was deleted', async ({
  page,
}, testInfo) => {
  await copyEchoingCistern(page)
  await goToLibrary(page)
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Back up all dungeons' }).click(),
  ])
  expect(download.suggestedFilename()).toMatch(/^unto-the-depths-backup-\d{4}-\d{2}-\d{2}\.zip$/)
  const backup = testInfo.outputPath('backup.zip')
  await download.saveAs(backup)
  await page.getByRole('button', { name: 'Move to trash: Echoing Cistern' }).click()
  await page.getByText('Trash (1)').click()
  await page.getByRole('button', { name: 'Delete permanently: Echoing Cistern' }).click()
  await page
    .getByRole('dialog', { name: 'Delete permanently?' })
    .getByRole('button', { name: 'Delete permanently' })
    .click()
  await expect(page.getByText('Trash (0)')).toBeVisible()

  await page.locator('input[type="file"]').setInputFiles(backup)

  await expect(page.getByRole('region', { name: 'Notifications' })).toContainText(
    'Restored 1 dungeon from the file.',
  )
  await expect(page.getByRole('link', { name: 'Echoing Cistern', exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: /\(copy\)/ })).toHaveCount(0)
})

test('restores as a copy when the dungeon is still there, so nothing is overwritten', async ({
  page,
}, testInfo) => {
  await copyEchoingCistern(page)
  await goToLibrary(page)
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Back up all dungeons' }).click(),
  ])
  const backup = testInfo.outputPath('backup.zip')
  await download.saveAs(backup)

  await page.locator('input[type="file"]').setInputFiles(backup)

  await expect(page.getByRole('link', { name: 'Echoing Cistern (copy)' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Echoing Cistern', exact: true })).toBeVisible()
})

test('says plainly when a file is not a backup', async ({ page }) => {
  await page.goto('/')

  await page.locator('input[type="file"]').setInputFiles({
    name: 'not-a-backup.zip',
    mimeType: 'application/zip',
    buffer: Buffer.from('this is not a zip file'),
  })

  await expect(page.getByRole('region', { name: 'Notifications' })).toContainText(
    'Could not restore from the file.',
  )
})

test('opens a print view from the editor, in rulebook order, and hides the app chrome when printing', async ({
  page,
}) => {
  await copyEchoingCistern(page)

  await page.getByRole('link', { name: 'Print view' }).click()

  await expect(page).toHaveURL(/\/print$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Echoing Cistern' })).toBeVisible()
  await expect(page.getByRole('heading', { level: 3 })).toHaveCount(12)
  await expect(page.getByRole('heading', { level: 3 }).first()).toHaveText(
    '1. Slimy Crossroads (D,T)',
  )
  await expect(page.getByRole('button', { name: 'Print' })).toBeVisible()

  await page.emulateMedia({ media: 'print' })

  await expect(page.getByRole('banner')).toBeHidden()
  await expect(page.getByRole('button', { name: 'Print' })).toBeHidden()
  await expect(page.getByRole('heading', { level: 1, name: 'Echoing Cistern' })).toBeVisible()
})

for (const theme of ['gothic', 'high-contrast'] as const) {
  test(`the print view has no detectable violations in the ${theme} theme`, async ({ page }) => {
    await startInTheme(page, theme)
    await copyEchoingCistern(page)
    await page.getByRole('link', { name: 'Print view' }).click()
    await expect(page.getByRole('heading', { level: 3 })).toHaveCount(12)

    expect(await findViolations(page)).toEqual([])
  })
}
