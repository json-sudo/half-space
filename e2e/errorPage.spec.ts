import { expect, test } from '@playwright/test'

test('an unknown address shows the error page, which links to Normal mode', async ({ page }) => {
  await page.goto('/nothing-here')

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page not found')
  await expect(page).toHaveTitle('Page not found - half-space')

  await page.getByRole('link', { name: 'Go to Normal mode' }).click()

  await expect(page).toHaveURL('/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Normal mode')
})
