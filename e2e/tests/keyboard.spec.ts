import { expect, test } from '@playwright/test'
import { PAGES } from './support/a11y'
import { expectCompleteTabWalk } from './support/keyboard'

for (const { name, path } of PAGES) {
  test(`the ${name} page can be tabbed through in both directions, with a visible focus ring at every stop`, async ({
    page,
  }) => {
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

    await expectCompleteTabWalk(page)
  })
}
