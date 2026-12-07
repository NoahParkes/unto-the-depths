import { expect, type Page } from '@playwright/test'

/**
 * What the keyboard focus is on, and how it is drawn.
 *
 * @argument id The start of the element's markup, which tells elements apart.
 * @argument label The element's accessible label, its field label, or its text.
 * @argument outlineStyle The computed outline style, where `none` means no ring is drawn.
 * @argument outlineWidth The computed outline width in pixels.
 */
export interface TabStop {
  readonly id: string
  readonly label: string
  readonly outlineStyle: string
  readonly outlineWidth: number
}

/**
 * Counts the elements a person can reach by pressing Tab: links, buttons and form controls that are
 * enabled, drawn, and not hidden, including by being inside a closed disclosure, and not removed
 * from the tab order.
 *
 * @param page The page to inspect.
 * @returns The number of tab stops.
 */
export async function countTabStops(page: Page): Promise<number> {
  return page.evaluate(
    () =>
      [
        ...document.querySelectorAll<HTMLElement>(
          'a[href], button, input, select, textarea, summary, [tabindex]',
        ),
      ].filter(
        (element) =>
          !element.hasAttribute('disabled') &&
          element.tabIndex >= 0 &&
          element.getClientRects().length > 0 &&
          getComputedStyle(element).visibility !== 'hidden' &&
          element.checkVisibility(),
      ).length,
  )
}

/**
 * Describes where the keyboard focus is.
 *
 * @param page The page to inspect.
 * @returns The element with focus, or an entry with an empty ID and no ring if nothing has focus.
 */
export async function describeFocus(page: Page): Promise<TabStop> {
  return page.evaluate(() => {
    const element = document.activeElement
    if (element === null || element === document.body) {
      return { id: '', label: '(nothing has focus)', outlineStyle: 'none', outlineWidth: 0 }
    }
    const fieldLabel =
      'labels' in element
        ? (element as HTMLInputElement).labels?.[0]?.textContent?.trim()
        : undefined
    const style = getComputedStyle(element)
    return {
      id: element.outerHTML.slice(0, 200),
      label:
        element.getAttribute('aria-label') ??
        fieldLabel ??
        element.textContent?.trim().slice(0, 40) ??
        '',
      outlineStyle: style.outlineStyle,
      outlineWidth: Number.parseFloat(style.outlineWidth),
    }
  })
}

/**
 * Moves the browser's keyboard starting point to the very top of the page, so the next Tab goes to
 * the first control, whatever was clicked or focused before. The browser remembers where focus last
 * was even after it is lost, so this focuses a throwaway element at the top, which is then removed.
 *
 * @param page The page.
 */
export async function resetFocusToTop(page: Page): Promise<void> {
  await page.evaluate(() => {
    const probe = document.createElement('span')
    probe.tabIndex = -1
    document.body.prepend(probe)
    probe.focus()
    probe.remove()
  })
}

/**
 * Tabs through the whole page and back again, checking that the skip link comes first, that every
 * stop is a different element, that each shows a focus ring at least 2px thick, and that
 * Shift+Tab returns to the start, which means no keyboard trap.
 *
 * @param page The page, which must be loaded and showing its heading.
 */
export async function expectCompleteTabWalk(page: Page): Promise<void> {
  await page.waitForLoadState('networkidle')
  await resetFocusToTop(page)
  const expected = await countTabStops(page)
  expect(expected).toBeGreaterThan(0)

  const stops: TabStop[] = []
  for (let press = 0; press < expected; press++) {
    await page.keyboard.press('Tab')
    stops.push(await describeFocus(page))
  }

  expect(stops[0]?.label).toBe('Skip to main content')
  expect(new Set(stops.map((stop) => stop.id)).size).toBe(expected)
  for (const stop of stops) {
    expect(stop.outlineStyle, `focus ring on '${stop.label}'`).not.toBe('none')
    expect(stop.outlineWidth, `focus ring width on '${stop.label}'`).toBeGreaterThanOrEqual(2)
  }

  for (let press = 1; press < expected; press++) await page.keyboard.press('Shift+Tab')
  expect((await describeFocus(page)).id).toBe(stops[0]?.id)
}
