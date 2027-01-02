import { AxeBuilder } from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const PAGE_EDGE_SIDES = 10
const COLUMN_WIDTH = 300
const BUTTON_SIZE = 44
const BLUE_RING = 'rgb(36, 104, 216)'
const GREY_RING = 'rgb(109, 121, 115)'

const modes = [
  { name: 'Normal mode', path: '/', mobileButtons: ['Undo', 'Redo', 'Controls', 'Menu'], desktopButtons: ['Undo', 'Redo', 'Reset', 'Clear'] },
  { name: 'FM mode', path: '/fm', mobileButtons: ['Controls', 'Menu'], desktopButtons: ['Reset'] },
]

async function closeControlsByKeyboard(page: Page) {
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
}

async function openAtWidth(page: Page, path: string, width: number) {
  await page.setViewportSize({ width, height: 800 })
  await page.goto(path)
  if (path === '/' && width < 1200) {
    await closeControlsByKeyboard(page)
  }
  await expect(page.getByRole('group', { name: 'Pitch' })).toBeVisible()
}

function listButtonNames(page: Page) {
  return page
    .getByRole('banner')
    .getByRole('button')
    .evaluateAll((buttons) => buttons.map((button) => button.getAttribute('aria-label')))
}

function measureSidewaysScroll(page: Page) {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
}

async function measureHeaderControls(page: Page) {
  const controls = await page.getByRole('banner').locator('a, button').all()

  return Promise.all(
    controls.map(async (control) => {
      const box = await control.boundingBox()
      if (!box) {
        throw new Error('A header control is not on screen')
      }
      return { ...box, isButton: await control.evaluate((element) => element.tagName === 'BUTTON') }
    }),
  )
}

for (const { name, path, mobileButtons, desktopButtons } of modes) {
  test(`the header of ${name} fits in one row at 360px`, async ({ page }) => {
    await openAtWidth(page, path, 360)

    const controls = await measureHeaderControls(page)

    expect(controls).toHaveLength(mobileButtons.length + 2)
    for (const { x, y, width, height, isButton } of controls) {
      expect(x).toBeGreaterThanOrEqual(0)
      expect(x + width).toBeLessThanOrEqual(360)
      expect(height).toBeGreaterThanOrEqual(BUTTON_SIZE)
      expect(y + height / 2).toBeCloseTo((controls[0]?.y ?? 0) + (controls[0]?.height ?? 0) / 2, 0)
      if (isButton) {
        expect(width).toBe(BUTTON_SIZE)
        expect(height).toBe(BUTTON_SIZE)
      }
    }
    expect(await measureSidewaysScroll(page)).toBe(0)
  })

  test(`${name} has the mobile header and no columns at 1199px`, async ({ page }) => {
    await openAtWidth(page, path, 1199)

    expect(await listButtonNames(page)).toEqual(mobileButtons)
    await expect(page.getByRole('banner').getByText('half-space')).toBeHidden()
    await expect(page.getByRole('link', { name: 'Normal mode', exact: true })).toHaveText('Normal')
    await expect(page.getByRole('link', { name: 'FM mode', exact: true })).toHaveText('FM')
    const pitch = await page.getByRole('group', { name: 'Pitch' }).boundingBox()
    expect(pitch?.x).toBe(PAGE_EDGE_SIDES)
    expect(pitch?.width).toBe(1199 - 2 * PAGE_EDGE_SIDES)
  })

  test(`${name} has the desktop header and a column each side of the pitch at 1200px`, async ({ page }) => {
    await openAtWidth(page, path, 1200)

    expect(await listButtonNames(page)).toEqual(desktopButtons)
    await expect(page.getByRole('banner').getByText('half-space')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Normal mode', exact: true })).toHaveText('Normal mode')
    await expect(page.getByRole('link', { name: 'FM mode', exact: true })).toHaveText('FM mode')
    const pitch = await page.getByRole('group', { name: 'Pitch' }).boundingBox()
    expect(pitch?.x).toBe(PAGE_EDGE_SIDES + COLUMN_WIDTH)
    expect(pitch?.width).toBe(1200 - 2 * (PAGE_EDGE_SIDES + COLUMN_WIDTH))
    expect(await measureSidewaysScroll(page)).toBe(0)
  })

  test(`the heading of ${name} is there for screen readers and is not shown`, async ({ page }) => {
    await page.goto(path)

    const heading = page.getByRole('heading', { level: 1, name })
    await expect(heading).toHaveCount(1)
    const clip = await heading.locator('..').boundingBox()
    expect(clip?.width).toBeLessThanOrEqual(1)
    expect(clip?.height).toBeLessThanOrEqual(1)
  })

  test(`disabled buttons of ${name} can be focused and show a grey focus ring`, async ({ page }) => {
    await openAtWidth(page, path, 1200)

    for (const buttonName of desktopButtons) {
      const button = page.getByRole('button', { name: buttonName })
      await button.focus()
      await expect(button).toBeFocused()
      await expect(button).toBeDisabled()
      await expect(button).toHaveCSS('opacity', '1')
      await expect(button).toHaveCSS('outline-color', GREY_RING)
    }
  })

  test(`an enabled button of ${name} shows the blue focus ring`, async ({ page }) => {
    await openAtWidth(page, path, 390)
    const menuButton = page.getByRole('button', { name: 'Menu' })

    await menuButton.focus()

    await expect(menuButton).toHaveCSS('outline-color', BLUE_RING)
  })

  test(`the menu of ${name} opens and closes by keyboard and has no accessibility problems`, async ({ page }) => {
    await openAtWidth(page, path, 390)
    const menuButton = page.getByRole('button', { name: 'Menu' })

    await menuButton.focus()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('menu')).toBeVisible()
    const items = page.getByRole('menuitem')
    for (const [itemIndex, item] of (await items.all()).entries()) {
      if (itemIndex > 0) {
        await page.keyboard.press('ArrowDown')
      }
      await expect(item).toBeFocused()
      await expect(item).toBeDisabled()
      await expect(item).toHaveCSS('opacity', '1')
      await expect(item).toHaveCSS('outline-color', GREY_RING)
    }
    await page.keyboard.press('Enter')
    await expect(page.getByRole('menu')).toBeVisible()
    const { violations } = await new AxeBuilder({ page }).analyze()
    await page.keyboard.press('Escape')

    expect(violations).toEqual([])
    await expect(page.getByRole('menu')).toHaveCount(0)
    await expect(menuButton).toBeFocused()
  })
}

const menusWithSomethingToDo = [
  {
    name: 'Normal mode',
    path: '/',
    change: async (page: Page) => {
      await page.getByRole('group', { name: 'My team', exact: true }).getByRole('button', { name: '4-3-3', exact: true }).click()
      await expect(page.getByRole('dialog')).toHaveCount(0)
    },
    enabledItem: 'Clear',
  },
  {
    name: 'FM mode',
    path: '/fm',
    change: async (page: Page) => {
      await page.getByRole('button', { name: /^Striker/ }).click()
      await page.getByRole('textbox', { name: 'Name' }).fill('Saka')
      await page.getByRole('textbox', { name: 'Name' }).press('Enter')
    },
    enabledItem: 'Reset',
  },
]

for (const { name, path, change, enabledItem } of menusWithSomethingToDo) {
  test(`the menu of ${name} has no accessibility problems with an item to press`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(path)
    await change(page)

    await page.getByRole('button', { name: 'Menu' }).focus()
    await page.keyboard.press('Enter')
    const item = page.getByRole('menuitem', { name: enabledItem })
    await expect(item).toBeEnabled()
    await item.hover()
    const { violations } = await new AxeBuilder({ page }).analyze()

    expect(violations).toEqual([])
  })
}

test('the menu closes when the window becomes desktop wide', async ({ page }) => {
  await openAtWidth(page, '/', 390)
  await page.getByRole('button', { name: 'Menu' }).click()
  await expect(page.getByRole('menu')).toBeVisible()

  await page.setViewportSize({ width: 1200, height: 800 })

  await expect(page.getByRole('menu')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Clear' })).toBeVisible()
})

test('the error page has only the logo and the mode links in its header', async ({ page }) => {
  await page.goto('/nothing-here')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

  expect(await listButtonNames(page)).toEqual([])
})
