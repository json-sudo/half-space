import { expect, type Page } from '@playwright/test'
import { showPitch } from './showPitch'

const DESKTOP_WIDTH = 1200

function hasControlsScreen(page: Page) {
  return (page.viewportSize()?.width ?? 0) < DESKTOP_WIDTH
}

export async function openWithPitchShowing(page: Page, path: string) {
  await page.goto(path)
  if (path === '/' && hasControlsScreen(page)) {
    await showPitch(page)
  }
  await expect(page.getByRole('group', { name: 'Pitch' })).toBeVisible()
}

export async function showControls(page: Page) {
  if (hasControlsScreen(page)) {
    await page.getByRole('button', { name: 'Controls' }).click()
  }
}

export async function expectControlsClosed(page: Page) {
  await expect(page.getByRole('dialog')).toHaveCount(0)
}
