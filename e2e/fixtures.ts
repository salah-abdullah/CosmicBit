import { test as base, expect } from '@playwright/test'
import { ALL, ISS, toTleText } from '../src/test/fixtures'

// 1x1 transparent PNG, served for map tiles so the globe never touches the network
const BLANK_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64'
)

export { ISS }

/**
 * `test` with three extras: CelesTrak and the map tile servers are mocked, and any console error or
 * uncaught exception fails the test.
 */
export const test = base.extend({
  page: async ({ page }, use) => {
    const problems: string[] = []
    page.on('pageerror', err => problems.push(`pageerror: ${err.message}`))
    page.on('console', msg => {
      if (msg.type() === 'error') problems.push(`console.error: ${msg.text()}`)
    })

    await page.route('https://celestrak.org/**', route =>
      route.fulfill({ contentType: 'text/plain', body: toTleText(ALL) })
    )
    await page.route(/gibs.earthdata.nasa.gov|tile.openstreetmap.org/, route =>
      route.fulfill({ contentType: 'image/png', body: BLANK_PNG })
    )

    await use(page)

    expect(problems, 'browser console errors').toEqual([])
  }
})

export { expect }
