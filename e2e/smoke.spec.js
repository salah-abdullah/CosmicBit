import { test, expect, ISS } from './fixtures.js'

const ISS_ID = '25544'

test.describe('routes load', () => {
  const routes = [
    ['/home', 'Dashboard'],
    ['/mission', 'Mission'],
    ['/satellites', 'Satellites'],
    ['/settings', 'Settings']
  ]

  for (const [path, title] of routes) {
    test(`${path} renders without errors`, async ({ page }) => {
      await page.goto(path)
      await expect(page.locator('header')).toBeVisible()
      await expect(page).toHaveTitle(new RegExp(title, 'i'))
    })
  }

  test('/ redirects to /home', async ({ page }) => {
    await page.goto('/')
    await expect(page).toHaveURL(/\/home$/)
  })
})

test('catalog lists satellites and opens a detail page', async ({ page }) => {
  await page.goto('/satellites')
  const link = page.getByRole('link', { name: ISS.name, exact: true })
  await expect(link).toBeVisible()

  await link.click()
  await expect(page).toHaveURL(new RegExp(`/satellites/${ISS_ID}$`))
  await expect(page.getByRole('heading', { level: 1, name: ISS.name })).toBeVisible()
})

test('catalog search filters the table', async ({ page }) => {
  await page.goto('/satellites')
  await expect(page.getByRole('link', { name: ISS.name, exact: true })).toBeVisible()

  await page.getByRole('textbox').first().fill('molniya')
  await expect(page.getByRole('link', { name: 'MOLNIYA 2-10', exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: ISS.name, exact: true })).toHaveCount(0)
})

test('globe renders a canvas and keeps the selection in the URL', async ({ page }) => {
  await page.goto(`/globe?sat=${ISS_ID}`)
  await expect(page.locator('canvas').first()).toBeVisible()
  await expect(page.getByText(ISS.name).first()).toBeVisible()
  await expect(page).toHaveURL(new RegExp(`sat=${ISS_ID}`))
})

test('leaving the globe tears it down without errors', async ({ page }) => {
  await page.goto(`/globe?sat=${ISS_ID}`)
  await expect(page.locator('canvas').first()).toBeVisible()

  await page.goto('/home')
  await page.goBack()
  await expect(page.locator('canvas').first()).toBeVisible()
})

test('theme toggle switches between dark and light', async ({ page }) => {
  await page.goto('/home')
  const root = page.locator('.v-theme--dark, .v-theme--light').first()
  const before = await root.getAttribute('class')

  await page
    .getByRole('button', { name: /light|dark/i })
    .first()
    .click()
  await expect.poll(async () => root.getAttribute('class')).not.toBe(before)
})
