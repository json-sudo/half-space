import { expect, test } from '@playwright/test'

test('Normal mode is at /', async ({ page }) => {
  await page.goto('/')

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Normal mode')
  await expect(page).toHaveTitle('Normal mode - half-space')
  await expect(page.getByRole('link', { name: 'Normal mode' })).toHaveAttribute(
    'aria-current',
    'page',
  )
})

test('FM mode is at /fm and stays there after a reload', async ({ page }) => {
  await page.goto('/fm')
  await page.reload()

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('FM mode')
  await expect(page).toHaveTitle('FM mode - half-space')
  await expect(page.getByRole('link', { name: 'FM mode' })).toHaveAttribute('aria-current', 'page')
})

test('switches modes using only the keyboard', async ({ page, browserName }) => {
  const isMacSafari = browserName === 'webkit' && process.platform === 'darwin'
  const tab = isMacSafari ? 'Alt+Tab' : 'Tab'
  await page.goto('/')

  await page.keyboard.press(tab)
  await page.keyboard.press(tab)
  await expect(page.getByRole('link', { name: 'FM mode' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('FM mode')

  await page.keyboard.press(`Shift+${tab}`)
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Normal mode')
})
