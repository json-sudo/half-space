import { expect, test } from '@playwright/test'

const addresses = [
  { path: '/', heading: 'Normal mode' },
  { path: '/fm', heading: 'FM mode' },
  { path: '/nothing-here', heading: 'Page not found' },
]

for (const { path, heading } of addresses) {
  test(`${path} still loads in a browser with no Intl.Segmenter, such as Firefox ESR 115`, async ({ page }) => {
    await page.addInitScript(() => Reflect.deleteProperty(Intl, 'Segmenter'))

    await page.goto(path)

    await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading)
  })
}
