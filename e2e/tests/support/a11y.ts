import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'

/**
 * The rule sets axe checks: WCAG 2.0, 2.1 and 2.2 at levels A and AA, plus axe's own best-practice rules.
 */
export const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']

/**
 * The violations axe reports.
 */
type Violations = Awaited<ReturnType<AxeBuilder['analyze']>>['violations']

/**
 * The theme setting the app stores, which tests use to start the app in a chosen theme.
 */
const SETTINGS_KEY = 'unto-the-depths:settings'

/**
 * Describes violations as one readable line each: the rule, how serious it is, what it says and
 * which elements are affected. An empty list means none were found.
 *
 * @param violations The violations axe reported.
 * @returns One line per violation.
 */
export function describeViolations(violations: Violations): string[] {
  return violations.map((violation) => {
    const where = violation.nodes.map((node) => String(node.target)).join(' | ')
    return `${violation.id} (${violation.impact ?? 'unknown'}): ${violation.help} - ${where}`
  })
}

/**
 * Scans the page as it is now with axe.
 *
 * @param page The page to scan.
 * @returns One line per violation found, or an empty list.
 */
export async function findViolations(page: Page): Promise<string[]> {
  const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze()
  return describeViolations(results.violations)
}

/**
 * Makes the app start in a given theme, by storing the setting before any page script runs.
 *
 * @param page The page that will be loaded.
 * @param theme The theme to start in, such as `gothic` or `high-contrast`.
 */
export async function startInTheme(page: Page, theme: string): Promise<void> {
  await page.addInitScript(
    ({ key, value }) => {
      localStorage.setItem(key, JSON.stringify({ theme: value }))
    },
    { key: SETTINGS_KEY, value: theme },
  )
}

/**
 * The pages of the app, as addresses, for tests that visit every one.
 */
export const PAGES = [
  { name: 'library', path: '/' },
  { name: 'examples', path: '/#/templates' },
  { name: 'settings', path: '/#/settings' },
  { name: 'design preview', path: '/#/design' },
  { name: 'editor', path: '/#/d/abc/r/r1' },
  { name: 'not found', path: '/#/nope' },
] as const
