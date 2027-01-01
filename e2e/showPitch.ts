import type { Page } from '@playwright/test'

export function showPitch(page: Page): Promise<void> {
  return page.getByRole('button', { name: 'Show pitch' }).click()
}
