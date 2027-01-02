import { AxeBuilder } from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { boxOf } from './panel'

const layouts = [
  {
    name: 'a phone',
    size: { width: 390, height: 844 },
    open: async (page: Page) => {
      await page.getByRole('button', { name: 'Menu' }).click()
      await page.getByRole('menuitem', { name: 'Reset' }).click()
    },
    openedFrom: (page: Page) => page.getByRole('button', { name: 'Menu' }),
    isStacked: true,
  },
  {
    name: 'a desktop',
    size: { width: 1440, height: 900 },
    open: (page: Page) => page.getByRole('button', { name: 'Reset' }).click(),
    openedFrom: (page: Page) => page.getByRole('button', { name: 'Reset' }),
    isStacked: false,
  },
]

function striker(page: Page) {
  return page.getByRole('group', { name: 'Pitch' }).getByRole('button', { name: /(^Striker, ST|, striker), my team/ })
}

async function openWithNamedStriker(page: Page) {
  await page.goto('/fm')
  await striker(page).click()
  await page.getByRole('textbox', { name: 'Name' }).fill('Saka')
  await page.getByRole('textbox', { name: 'Name' }).press('Enter')
  await expect(striker(page)).toHaveAccessibleName(/^Saka/)
}

function inDialog(page: Page, button: string) {
  return page.getByRole('alertdialog').getByRole('button', { name: button })
}

for (const { name, size, open, openedFrom, isStacked } of layouts) {
  test.describe(`the FM mode Reset dialog on ${name}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.setViewportSize(size)
      await openWithNamedStriker(page)
      await open(page)
      await expect(page.getByRole('alertdialog', { name: 'Reset FM mode?' })).toBeVisible()
    })

    test(`has its buttons ${isStacked ? 'stacked, "Reset" first' : 'side by side, "Cancel" first'}, with focus on "Cancel"`, async ({ page }) => {
      await expect(inDialog(page, 'Cancel')).toBeFocused()
      await expect(async () => {
        const cancel = await boxOf(inDialog(page, 'Cancel'))
        const reset = await boxOf(inDialog(page, 'Reset'))
        if (isStacked) {
          expect(reset.y + reset.height).toBeLessThanOrEqual(cancel.y)
          expect(reset.x).toBeCloseTo(cancel.x, 0)
        } else {
          expect(cancel.x + cancel.width).toBeLessThanOrEqual(reset.x)
          expect(cancel.y).toBeCloseTo(reset.y, 0)
        }
      }).toPass()
    })

    test('has no accessibility problems', async ({ page }) => {
      await expect(inDialog(page, 'Cancel')).toBeFocused()

      const { violations } = await new AxeBuilder({ page }).analyze()

      expect(violations).toEqual([])
    })

    test('stays open for a click outside it', async ({ page }) => {
      await page.mouse.click(5, 5)

      await expect(page.getByRole('alertdialog')).toBeVisible()
    })

    for (const { way, close } of [
      { way: '"Cancel"', close: (page: Page) => inDialog(page, 'Cancel').click() },
      { way: 'Escape', close: (page: Page) => page.keyboard.press('Escape') },
    ]) {
      test(`closes on ${way}, changing nothing, with focus back and the panel still open`, async ({ page }) => {
        await close(page)

        await expect(page.getByRole('alertdialog')).toHaveCount(0)
        await expect(openedFrom(page)).toBeFocused()
        await expect(page.getByRole('region', { name: 'Striker' })).toBeVisible()
        await expect(striker(page)).toHaveAccessibleName(/^Saka/)
      })
    }

    test('removes the name on "Reset", and says so', async ({ page }) => {
      await inDialog(page, 'Reset').click()

      await expect(page.getByRole('alertdialog')).toHaveCount(0)
      await expect(striker(page)).toHaveAccessibleName(/^Striker/)
      await expect(page.getByRole('textbox', { name: 'Name' })).toHaveValue('')
      await expect(page.locator('[role="log"] p').last()).toHaveText('Formation reset')
    })
  })
}
