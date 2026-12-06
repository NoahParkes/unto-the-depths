import { gzipSync } from 'node:zlib'
import { expect, test, type Response } from '@playwright/test'

/**
 * The most the first load may download, in bytes after gzip compression, which is what a hosting
 * service sends. Each limit is set above the size measured at the time, and a rise that trips one
 * should be explained, not just allowed: either something was imported by accident, or the app has
 * grown on purpose and the limit should be raised in the same commit, with the reason in its message.
 *
 * These are interim limits set before the sizes were known: the library page was the first to
 * bring in IndexedDB and the validation code (and so Zod). Once the real sizes are printed, set
 * each limit to about 30% above them.
 */
const BUDGET = {
  document: 3 * 1024,
  script: 150 * 1024,
  stylesheet: 5 * 1024,
  total: 160 * 1024,
} as const

/**
 * The kinds of file that count towards the first load.
 */
const COUNTED_TYPES = ['document', 'script', 'stylesheet', 'font', 'image'] as const

/**
 * One file the page loaded.
 *
 * @argument url The file's address.
 * @argument type The kind of file.
 * @argument bytes The file's size after gzip compression.
 */
interface Measurement {
  readonly url: string
  readonly type: string
  readonly bytes: number
}

/**
 * Measures one response, if it is a kind of file that counts.
 *
 * @param response The response to measure.
 * @returns The measurement, or undefined if the file does not count or its body is not available.
 */
async function measure(response: Response): Promise<Measurement | undefined> {
  const type = response.request().resourceType()
  if (!COUNTED_TYPES.some((counted) => counted === type)) return undefined
  try {
    return { url: response.url(), type, bytes: gzipSync(await response.body()).length }
  } catch {
    return undefined
  }
}

/**
 * Adds up the sizes of one kind of file.
 *
 * @param measurements Everything that was loaded.
 * @param type The kind of file to add up.
 * @returns The total in bytes.
 */
function totalOf(measurements: readonly Measurement[], type: string): number {
  return measurements
    .filter((measurement) => measurement.type === type)
    .reduce((sum, measurement) => sum + measurement.bytes, 0)
}

/**
 * Writes a size as kilobytes.
 *
 * @param bytes The size in bytes.
 * @returns The size such as `12.3 kB`.
 */
function kilobytes(bytes: number): string {
  return `${(bytes / 1024).toFixed(1)} kB`
}

test('the first load stays within the size budget', async ({ page }) => {
  const pending: Promise<Measurement | undefined>[] = []
  page.on('response', (response) => {
    pending.push(measure(response))
  })

  await page.goto('/')
  await page.waitForLoadState('networkidle')
  const measurements = (await Promise.all(pending)).filter(
    (measurement): measurement is Measurement => measurement !== undefined,
  )

  const totals = {
    document: totalOf(measurements, 'document'),
    script: totalOf(measurements, 'script'),
    stylesheet: totalOf(measurements, 'stylesheet'),
    total: measurements.reduce((sum, measurement) => sum + measurement.bytes, 0),
  }
  console.log(
    [
      'First load, after gzip:',
      ...measurements.map(
        (measurement) =>
          `  ${kilobytes(measurement.bytes).padStart(9)}  ${measurement.type.padEnd(10)}  ${new URL(measurement.url).pathname}`,
      ),
      `  document ${kilobytes(totals.document)}, scripts ${kilobytes(totals.script)}, styles ${kilobytes(totals.stylesheet)}, total ${kilobytes(totals.total)}`,
    ].join('\n'),
  )

  expect(measurements.length).toBeGreaterThan(0)
  expect(totals.document, 'the page itself').toBeLessThanOrEqual(BUDGET.document)
  expect(totals.script, 'scripts').toBeLessThanOrEqual(BUDGET.script)
  expect(totals.stylesheet, 'stylesheets').toBeLessThanOrEqual(BUDGET.stylesheet)
  expect(totals.total, 'everything together').toBeLessThanOrEqual(BUDGET.total)
})
