import { AxeBuilder } from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

const screens = [
  { name: 'Normal mode', path: '/' },
  { name: 'FM mode', path: '/fm' },
  { name: 'the error page', path: '/nothing-here' },
]

for (const { name, path } of screens) {
  test(`${name} has no accessibility problems`, async ({ page }) => {
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

    const { violations } = await new AxeBuilder({ page }).analyze()

    expect(violations).toEqual([])
  })

  test(`${name} does not scroll sideways`, async ({ page }) => {
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )

    expect(overflow).toBe(0)
  })

  test(`${name} loads its fonts from our own site and nothing from others`, async ({
    page,
    baseURL,
  }) => {
    const requests: string[] = []
    page.on('request', (request) => requests.push(request.url()))

    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await page.evaluate(() => document.fonts.ready)

    const fromElsewhere = requests.filter(
      (url) => !url.startsWith('data:') && new URL(url).origin !== baseURL,
    )
    expect(fromElsewhere).toEqual([])
    expect(requests.some((url) => url.endsWith('.woff2'))).toBe(true)
  })
}

test('the look changes at 1200px and not at 1199px', async ({ page }) => {
  const brand = page.getByRole('banner').getByText('half-space')
  await page.setViewportSize({ width: 1199, height: 900 })
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(brand).toBeHidden()

  await page.setViewportSize({ width: 1200, height: 900 })
  await expect(brand).toBeVisible()
})
