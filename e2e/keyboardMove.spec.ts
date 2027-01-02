import { expect, test, type Locator, type Page } from '@playwright/test'
import {
  ball,
  centreOf,
  drag,
  expectAt,
  focusRingOf,
  leftBack,
  offsetBy,
  openWithPlayers,
  pitch,
  readNameEdges,
  readSpotOnPitch,
  spotOnPitch,
  striker,
} from './drag'
import { boxOf } from './panel'

const GRASS_WIDTH_IN_METRES = 73
// From the baseline to the top of a name's capital letters, in the name's own units
const LETTER_HEIGHT = 32

async function pixelsPerMetre(page: Page): Promise<number> {
  const grass = await boxOf(page.getByTestId('grass'))

  return grass.width / GRASS_WIDTH_IN_METRES
}

async function pickUpByKeyboard(page: Page, player: Locator) {
  await player.focus()
  await page.keyboard.press('Space')
}

const arrows = [
  { key: 'ArrowUp', across: 0, down: -2 },
  { key: 'ArrowDown', across: 0, down: 2 },
  { key: 'ArrowLeft', across: -2, down: 0 },
  { key: 'ArrowRight', across: 2, down: 0 },
  { key: 'Shift+ArrowDown', across: 0, down: 10 },
  { key: 'Shift+ArrowLeft', across: -10, down: 0 },
  { key: 'Shift+ArrowUp', across: 0, down: -10 },
  { key: 'Shift+ArrowRight', across: 10, down: 0 },
]

for (const { key, across, down } of arrows) {
  test(`${key} moves a picked-up player that way on screen`, async ({ page }) => {
    await openWithPlayers(page)
    const unit = await pixelsPerMetre(page)
    const from = await centreOf(striker(page))
    await pickUpByKeyboard(page, striker(page))

    await page.keyboard.press(key)

    await expectAt(striker(page), offsetBy(from, across * unit, down * unit))
    await expect(striker(page)).toBeFocused()
  })
}

test('Space drops a picked-up player, as one undo step', async ({ page }) => {
  await openWithPlayers(page)
  const unit = await pixelsPerMetre(page)
  const from = await centreOf(striker(page))
  await pickUpByKeyboard(page, striker(page))
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowDown')

  await page.keyboard.press('Space')

  await expectAt(striker(page), offsetBy(from, 0, 4 * unit))
  await page.getByRole('button', { name: 'Undo' }).click()
  await expectAt(striker(page), from)
})

test('the ball can be picked up, and stops at the lines', async ({ page }) => {
  await openWithPlayers(page)
  await pickUpByKeyboard(page, ball(page))

  for (let press = 0; press < 5; press += 1) await page.keyboard.press('Shift+ArrowLeft')
  await page.keyboard.press('Space')

  await expectAt(ball(page), await spotOnPitch(page, { x: 0, y: 50 }))
  await expect(ball(page)).toHaveAccessibleName('Ball, left, middle third')
})

const waysToPutBack = [
  { way: 'Escape', leave: (page: Page) => page.keyboard.press('Escape') },
  { way: 'Tab off the pitch', leave: (page: Page) => page.keyboard.press('Tab') },
  { way: 'focus moving off the pitch', leave: (page: Page) => page.getByRole('link', { name: /^Normal/ }).focus() },
]

for (const { way, leave } of waysToPutBack) {
  test(`${way} puts a picked-up player back, with no undo step of its own`, async ({ page }) => {
    await openWithPlayers(page)
    const from = await centreOf(striker(page))
    await pickUpByKeyboard(page, striker(page))
    await page.keyboard.press('Shift+ArrowDown')

    await leave(page)

    await expectAt(striker(page), from)
    await page.getByRole('button', { name: 'Undo' }).click()
    await expect(pitch(page).getByRole('button', { name: /striker/i })).toHaveCount(0)
  })
}

test('in a window under 500px tall, Space picks up without scrolling the page', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 499 })
  await openWithPlayers(page)
  await striker(page).focus()
  const before = await page.evaluate(() => window.scrollY)

  await page.keyboard.press('Space')

  await expect(page.getByRole('button', { name: 'Undo' })).toHaveAttribute('aria-disabled', 'true')
  expect(await page.evaluate(() => window.scrollY)).toBe(before)
})

test('Enter drops a picked-up player, and Home and End do nothing before that', async ({ page }) => {
  await openWithPlayers(page)
  const unit = await pixelsPerMetre(page)
  const from = await centreOf(striker(page))
  await pickUpByKeyboard(page, striker(page))
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Home')
  await page.keyboard.press('End')
  await expect(striker(page)).toBeFocused()

  await page.keyboard.press('Enter')

  await expect(page.getByRole('region')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Undo' })).not.toHaveAttribute('aria-disabled')
  await expectAt(striker(page), offsetBy(from, 0, 2 * unit))
})

test('a click on another player puts a picked-up player back, and selects the other', async ({ page }) => {
  await openWithPlayers(page)
  const home = await readSpotOnPitch(striker(page))
  await pickUpByKeyboard(page, striker(page))
  await page.keyboard.press('Shift+ArrowDown')

  await leftBack(page).click()

  expect(await readSpotOnPitch(striker(page))).toBe(home)
  await expect(page.getByRole('region', { name: 'Left back' })).toBeVisible()
})

test('a drag puts a picked-up player back, then drags as usual', async ({ page }) => {
  await openWithPlayers(page)
  const from = await centreOf(striker(page))
  await pickUpByKeyboard(page, striker(page))
  await page.keyboard.press('Shift+ArrowDown')
  const spot = await spotOnPitch(page, { x: 25, y: 35 })

  await drag(page, await centreOf(leftBack(page)), spot)

  await expectAt(striker(page), from)
  await expectAt(leftBack(page), spot)
})

test('a picked-up player has four arrows and a shadow, until dropped', async ({ page }) => {
  await openWithPlayers(page)
  await expect(page.locator('[data-held-arrows]')).toHaveCount(0)

  await pickUpByKeyboard(page, striker(page))
  await expect(page.locator('[data-held-arrows]')).toBeVisible()
  await expect(page.locator('[data-held-shadow]')).toBeVisible()
  await page.keyboard.press('Space')

  await expect(page.locator('[data-held-arrows]')).toHaveCount(0)
})

test('a player reached by keyboard is drawn on top, with their ring', async ({ page }) => {
  await openWithPlayers(page)
  const spot = await centreOf(leftBack(page))
  await drag(page, await centreOf(striker(page)), spot)
  await striker(page).focus()
  await page.keyboard.press('Home')
  while (!(await leftBack(page).evaluate((player) => player === document.activeElement))) {
    await page.keyboard.press('ArrowRight')
  }
  const topmost = () =>
    page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.closest('[data-raised-copy]')?.getAttribute('data-raised-copy'), spot)
  const id = await leftBack(page).getAttribute('data-player')

  await expect(await focusRingOf(leftBack(page))).toBeVisible()
  expect(await topmost()).toBe(id)
  await page.keyboard.press('Tab')
  expect(await topmost()).not.toBe(id)
})

test('the ball has arrows and a shadow while picked up, and loses them when dropped', async ({ page }) => {
  await openWithPlayers(page)

  await pickUpByKeyboard(page, ball(page))
  await expect(ball(page).locator('[data-held-arrows]')).toBeVisible()
  await expect(ball(page).locator('[data-held-shadow]')).toBeVisible()
  await page.keyboard.press('Space')

  await expect(page.locator('[data-held-arrows]')).toHaveCount(0)
})

test('a name moves out past the bottom arrow while its player is picked up', async ({ page }) => {
  await openWithPlayers(page)
  await striker(page).click()
  await page.getByRole('textbox', { name: 'Name' }).fill('Saka')
  await page.keyboard.press('Enter')
  await page.getByRole('button', { name: 'Close' }).click()
  const name = page.locator('[data-name-text]')
  const home = await readNameEdges(name)
  const readLettersTop = () =>
    name.evaluate((text, height) => {
      const matrix = text instanceof SVGTextElement ? text.getScreenCTM() : null

      return matrix ? matrix.f - height * matrix.a : 0
    }, LETTER_HEIGHT)

  await pickUpByKeyboard(page, striker(page))

  await expect(async () => {
    const drawn = await boxOf(page.locator('[data-held-arrows]'))

    expect(await readLettersTop()).toBeGreaterThanOrEqual(drawn.y + drawn.height - 1)
  }).toPass({ timeout: 2000 })
  await page.keyboard.press('Space')
  await expect(async () => expect((await readNameEdges(name)).baseline).toBeCloseTo(home.baseline, 0)).toPass({ timeout: 2000 })
})
