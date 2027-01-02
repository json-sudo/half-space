import { AxeBuilder } from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { expectControlsClosed, openWithPitchShowing, showControls } from './controls'
import { showPitch } from './showPitch'

const DESKTOP = { width: 1440, height: 900 }
const PITCH_PLAYERS = '[data-player]:not([aria-hidden])'

const modes = [
  { name: 'Normal mode', path: '/', side: 'right' },
  { name: 'FM mode', path: '/fm', side: 'left' },
]

async function openOnDesktop(page: Page, path: string) {
  await page.setViewportSize(DESKTOP)
  await page.goto(path)
  await expect(page.getByRole('group', { name: 'Pitch' })).toBeVisible()
}

function button(page: Page, name: string) {
  return page.getByRole('group', { name: 'My team', exact: true }).getByRole('button', { name, exact: true })
}

function moreOrChosenButton(page: Page) {
  return page.getByRole('group', { name: 'My team', exact: true }).locator('button[aria-expanded]')
}

function searchBox(page: Page) {
  return page.getByRole('combobox', { name: 'Search formations' })
}

function option(page: Page, name: string) {
  return page.getByRole('option', { name, exact: true })
}

async function chooseFromList(page: Page, formationName: string) {
  await moreOrChosenButton(page).click()
  await option(page, formationName).click()
}

for (const { name, path, side } of modes) {
  test(`the formation picker of ${name} is in the column on the ${side}`, async ({ page }) => {
    await openOnDesktop(page, path)

    const picker = await page.getByRole('group', { name: 'My team', exact: true }).boundingBox()
    const pitch = await page.getByRole('group', { name: 'Pitch' }).boundingBox()
    if (!picker || !pitch) {
      throw new Error('The picker or the pitch is not on screen')
    }

    if (side === 'right') {
      expect(picker.x).toBeGreaterThanOrEqual(pitch.x + pitch.width)
    } else {
      expect(picker.x + picker.width).toBeLessThanOrEqual(pitch.x)
    }
  })

  for (const height of [900, 500]) {
    test(`the open list of ${name} leaves the whole pitch on screen ${height}px tall`, async ({ page }) => {
      await page.setViewportSize({ width: 1200, height })
      await page.goto(path)
      const pitchBefore = await page.getByRole('group', { name: 'Pitch' }).boundingBox()

      await moreOrChosenButton(page).click()

      await expect(searchBox(page)).toBeVisible()
      expect(await page.getByRole('group', { name: 'Pitch' }).boundingBox()).toEqual(pitchBefore)
      expect(await page.evaluate(() => document.documentElement.scrollHeight - document.documentElement.clientHeight)).toBe(0)
    })
  }

  test(`the picker of ${name} has no accessibility problems, with its list open or empty`, async ({ page }) => {
    await openOnDesktop(page, path)
    await moreOrChosenButton(page).click()

    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])

    await searchBox(page).fill('999')
    await expect(page.getByText('No other formations found')).toBeVisible()
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  })
}

function readCaretDirection(page: Page) {
  return moreOrChosenButton(page)
    .locator('svg')
    .evaluate((caret) => (Math.round(new DOMMatrix(getComputedStyle(caret).transform).a) === -1 ? 'up' : 'down'))
}

test('the caret on More turns to point up while the list is open', async ({ page }) => {
  await openOnDesktop(page, '/')
  const caret = moreOrChosenButton(page).locator('svg')
  await expect(caret).toHaveCSS('transition-duration', '0.25s')
  await expect(caret).toHaveCSS('transition-timing-function', 'ease-out')
  expect(await readCaretDirection(page)).toBe('down')

  await moreOrChosenButton(page).click()
  await expect.poll(() => readCaretDirection(page)).toBe('up')

  await page.keyboard.press('Escape')
  await expect.poll(() => readCaretDirection(page)).toBe('down')
})

test('with reduced motion, the caret flips with no transition', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openOnDesktop(page, '/')
  await expect(moreOrChosenButton(page).locator('svg')).toHaveCSS('transition-duration', '0s')

  await moreOrChosenButton(page).click()

  expect(await readCaretDirection(page)).toBe('up')
})

test('choosing from the list with a mouse closes it and puts focus on More', async ({ page }) => {
  await openOnDesktop(page, '/')
  await moreOrChosenButton(page).click()
  await expect(searchBox(page)).toBeFocused()

  await option(page, '4-4-2').click()

  await expect(searchBox(page)).toHaveCount(0)
  await expect(moreOrChosenButton(page)).toBeFocused()
  await expect(moreOrChosenButton(page)).toHaveText('4-4-2')
  await expect(moreOrChosenButton(page)).toHaveAttribute('aria-pressed', 'true')
})

test('the list can be searched and chosen from by keyboard', async ({ page }) => {
  await openOnDesktop(page, '/')
  await moreOrChosenButton(page).focus()
  await page.keyboard.press('Enter')
  await expect(searchBox(page)).toBeFocused()

  await page.keyboard.type('442')
  await expect(page.getByRole('option')).toHaveText(['4-4-2', '4-4-2 diamond'])
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')

  await expect(moreOrChosenButton(page)).toBeFocused()
  await expect(moreOrChosenButton(page)).toHaveText('4-4-2 diamond')
})

test('the list closes on Escape, on More, on a formation button, on a click elsewhere and on tabbing away', async ({ page }) => {
  await openOnDesktop(page, '/')
  const closes = async (close: () => Promise<void>) => {
    await moreOrChosenButton(page).click()
    await expect(searchBox(page)).toBeVisible()
    await close()
    await expect(searchBox(page)).toHaveCount(0)
  }

  await closes(() => page.keyboard.press('Escape'))
  await expect(moreOrChosenButton(page)).toBeFocused()
  await closes(() => moreOrChosenButton(page).click())
  await closes(() => button(page, '4-3-3').click())
  await expect(button(page, '4-3-3')).toBeFocused()
  await closes(() => page.getByRole('group', { name: 'Pitch' }).click())
  await closes(() => page.getByRole('link', { name: 'FM mode' }).focus())
})

test.describe('on a touch screen', () => {
  test.use({ hasTouch: true })

  test('the keyboard stays closed until the search box is tapped', async ({ page }) => {
    await openOnDesktop(page, '/')

    await moreOrChosenButton(page).tap()

    await expect(option(page, '4-4-2')).toBeVisible()
    await expect(searchBox(page)).not.toBeFocused()
    await searchBox(page).tap()
    await expect(searchBox(page)).toBeFocused()
  })

  test('tapping a formation in the list chooses it and puts focus on More', async ({ page }) => {
    await openOnDesktop(page, '/')
    await moreOrChosenButton(page).tap()
    await searchBox(page).tap()

    await option(page, '4-4-2').tap()

    await expect(searchBox(page)).toHaveCount(0)
    await expect(moreOrChosenButton(page)).toHaveText('4-4-2')
    await expect(moreOrChosenButton(page)).toBeFocused()
  })
})

async function expectChosen(page: Page, formationName: string) {
  await showControls(page)
  await expect(moreOrChosenButton(page)).toHaveText(formationName)
  await page.keyboard.press('Escape')
  await expectControlsClosed(page)
}

test('both plans and the undo steps survive switching modes', async ({ page }) => {
  await openWithPitchShowing(page, '/')
  await showControls(page)
  await chooseFromList(page, '4-4-2')
  await page.getByRole('link', { name: 'FM mode' }).click()
  await showControls(page)
  await chooseFromList(page, '3-5-2')

  await page.getByRole('link', { name: 'Normal mode' }).click()

  await expect(page.locator(PITCH_PLAYERS)).toHaveCount(10)
  await expectChosen(page, '4-4-2')
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.locator(PITCH_PLAYERS)).toHaveCount(0)
  await page.getByRole('link', { name: 'FM mode' }).click()
  await expectChosen(page, '3-5-2')
})

test('Undo, Redo and Clear in the header work on the plan', async ({ page }) => {
  await openOnDesktop(page, '/')
  await button(page, '4-3-3').click()
  const players = page.locator(PITCH_PLAYERS)
  const press = (name: string) => page.getByRole('banner').getByRole('button', { name }).click()

  await press('Undo')
  await expect(players).toHaveCount(0)
  await press('Redo')
  await expect(players).toHaveCount(10)
  await press('Clear')
  await expect(players).toHaveCount(0)
  await press('Undo')
  await expect(players).toHaveCount(10)
})

test('Undo, Redo and Clear work from the mobile header and menu', async ({ page }) => {
  await openOnDesktop(page, '/')
  await button(page, '4-3-3').click()
  await page.setViewportSize({ width: 390, height: 844 })
  const players = page.locator(PITCH_PLAYERS)

  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(players).toHaveCount(0)
  await page.getByRole('button', { name: 'Redo' }).click()
  await expect(players).toHaveCount(10)
  await page.getByRole('button', { name: 'Menu' }).click()
  await page.getByRole('menuitem', { name: 'Clear' }).click()
  await showPitch(page)
  await expect(players).toHaveCount(0)
})

test('the shortcuts undo and redo, and are ignored while typing a search', async ({ page }) => {
  await openOnDesktop(page, '/')
  await button(page, '4-3-3').click()
  const players = page.locator(PITCH_PLAYERS)

  await page.keyboard.press('ControlOrMeta+z')
  await expect(players).toHaveCount(0)
  await page.keyboard.press('ControlOrMeta+Shift+z')
  await expect(players).toHaveCount(10)
  await moreOrChosenButton(page).click()
  await page.keyboard.type('44')
  await page.keyboard.press('ControlOrMeta+z')
  await expect(searchBox(page)).toBeFocused()
  await expect(players).toHaveCount(10)
})

test('the shortcuts undo and redo, and are ignored while typing a name', async ({ page }) => {
  await openWithPitchShowing(page, '/')
  await showControls(page)
  await button(page, '4-3-3').click()
  await expectControlsClosed(page)
  const players = page.locator(PITCH_PLAYERS)
  await expect(players).toHaveCount(10)

  await page.keyboard.press('ControlOrMeta+z')
  await expect(players).toHaveCount(0)
  await page.keyboard.press('ControlOrMeta+Shift+z')
  await expect(players).toHaveCount(10)

  await page.getByRole('button', { name: /^Striker/ }).click()
  const nameBox = page.getByRole('textbox', { name: 'Name' })
  await nameBox.pressSequentially('Saka')
  await page.keyboard.press('ControlOrMeta+z')
  await expect(nameBox).toBeFocused()
  await expect(players).toHaveCount(10)
})
