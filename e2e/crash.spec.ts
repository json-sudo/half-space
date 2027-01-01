import { AxeBuilder } from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

function breakTheWidthCheck(page: Page) {
  return page.addInitScript(() => {
    window.matchMedia = () => {
      throw new Error('forced crash')
    }
  })
}

function breakDrawingFmMode(page: Page) {
  return page.addInitScript((elementOnlyThePitchDraws) => {
    const createElement = document.createElementNS.bind(document)
    Object.defineProperty(document, 'createElementNS', {
      value: (namespace: string, name: string) => {
        if (name === elementOnlyThePitchDraws && location.pathname === '/fm') {
          throw new Error('forced crash')
        }
        return createElement(namespace, name)
      },
    })
  }, 'rect')
}

async function expectNoAccessibilityProblems(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze()

  expect(violations).toEqual([])
}

test('a crash outside the modes says that both start afresh', async ({ page }) => {
  await breakTheWidthCheck(page)
  await page.goto('/')

  await expect(page.getByRole('alert')).toContainText('Trying again starts Normal mode and FM mode afresh.')
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible()
  await expectNoAccessibilityProblems(page)
})

test('a mode that cannot be drawn leaves the header and the other mode working', async ({ page }) => {
  await breakDrawingFmMode(page)
  await page.goto('/fm')

  await expect(page.getByRole('alert')).toContainText('Trying again starts FM mode afresh.')
  await expectNoAccessibilityProblems(page)

  await page.getByRole('link', { name: 'Normal mode' }).click()

  await expect(page.getByRole('group', { name: 'Pitch' })).toBeVisible()
})
