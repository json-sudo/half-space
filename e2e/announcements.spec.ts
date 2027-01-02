import { expect, test, type Page } from '@playwright/test'
import { showPitch } from './showPitch'

const PHONE = { width: 390, height: 844 }
const DESKTOP = { width: 1440, height: 900 }

function announcements(page: Page) {
  return page.locator('[role="log"] p')
}

function isOpenToScreenReaders(page: Page) {
  return page.locator('[role="log"]').evaluate((log) => log.closest('[inert], [aria-hidden="true"]') === null)
}

function formationButton(page: Page, name: string) {
  return page.getByRole('group', { name: 'My team', exact: true }).getByRole('button', { name, exact: true })
}

test('two undos in a row are both read out', async ({ page }) => {
  await page.setViewportSize(DESKTOP)
  await page.goto('/')
  await formationButton(page, '4-3-3').click()
  await formationButton(page, '4-2-3-1').click()

  await page.getByRole('button', { name: 'Undo' }).click()
  await page.getByRole('button', { name: 'Undo' }).click()

  await expect(announcements(page)).toHaveText(['My team, 4-3-3', 'My team, 4-2-3-1', 'Undone', 'Undone'])
})

test('"Pitch cleared" waits for the controls to close, in a log that the menu and controls leave open', async ({ page }) => {
  await page.setViewportSize(PHONE)
  await page.goto('/')
  await expect(page.getByRole('dialog', { name: 'Controls' })).toBeVisible()
  expect(await isOpenToScreenReaders(page)).toBe(true)
  await formationButton(page, '4-3-3').click()

  await page.getByRole('button', { name: 'Menu' }).click()
  await expect(page.getByRole('menu')).toBeVisible()
  expect(await isOpenToScreenReaders(page)).toBe(true)
  await page.getByRole('menuitem', { name: 'Clear' }).click()

  await expect(page.getByRole('dialog', { name: 'Controls' })).toBeVisible()
  expect(await isOpenToScreenReaders(page)).toBe(true)
  await expect(announcements(page)).toHaveText(['My team, 4-3-3'])

  await showPitch(page)
  await expect(announcements(page)).toHaveText(['My team, 4-3-3', 'Pitch cleared'])
})
