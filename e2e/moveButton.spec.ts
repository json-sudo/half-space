import { AxeBuilder } from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { centreOf, drag, expectAt, leftBack, offsetBy, openWithPlayers, pitch, readSpotOnPitch, spotOnPitch, striker } from './drag'
import { boxOf, expectAbovePanel } from './panel'

const GRASS_WIDTH_IN_METRES = 73
const SHORT = { width: 844, height: 499 }
const windows = [
  { name: 'a phone', width: 390, height: 844 },
  { name: 'a small phone', width: 360, height: 640 },
  { name: 'a tablet', width: 820, height: 1180 },
  { name: 'a desktop', width: 1440, height: 900 },
  { name: 'a window 500px tall', width: 844, height: 500 },
]
const SPOT = { x: 25, y: 35 }

async function expectArrowsAbovePanel(page: Page) {
  await expect(async () => {
    const drawn = await boxOf(page.locator('[data-held-arrows]'))

    expect(drawn.y + drawn.height).toBeLessThanOrEqual((await boxOf(page.getByRole('region'))).y)
    expect(drawn.y).toBeGreaterThanOrEqual(0)
  }).toPass({ timeout: 2000 })
}

function button(page: Page, name: string) {
  return page.getByRole('button', { name, exact: true })
}

async function pixelsPerMetre(page: Page): Promise<number> {
  const grass = await boxOf(page.getByTestId('grass'))

  return grass.width / GRASS_WIDTH_IN_METRES
}

async function startMoving(page: Page) {
  await striker(page).click()
  await button(page, 'Move').click()
  await expect(button(page, 'Move up')).toBeFocused()
}

const arrows = [
  { name: 'Move up', across: 0, down: -2 },
  { name: 'Move down', across: 0, down: 2 },
  { name: 'Move left', across: -2, down: 0 },
  { name: 'Move right', across: 2, down: 0 },
]

for (const { name, across, down } of arrows) {
  test(`the ${name} button moves the player that way on screen`, async ({ page }) => {
    await openWithPlayers(page)
    await startMoving(page)
    const unit = await pixelsPerMetre(page)
    const from = await centreOf(striker(page))

    await button(page, name).click()

    await expectAt(striker(page), offsetBy(from, across * unit, down * unit))
  })
}

test('a click on the pitch moves the player there, and Done keeps it as one undo step', async ({ page }) => {
  await openWithPlayers(page)
  await startMoving(page)
  const home = await centreOf(striker(page))
  const spot = await spotOnPitch(page, SPOT)

  await page.mouse.click(spot.x, spot.y)
  await expectAt(striker(page), spot)
  await page.keyboard.press('ArrowLeft')
  await button(page, 'Done').click()

  await expect(button(page, 'Move')).toBeFocused()
  await expect(striker(page)).toHaveAccessibleName(/left half-space|, left,/)
  await button(page, 'Undo').click()
  await expectAt(striker(page), home)
})

test('a click on another player moves the player there, without selecting the other', async ({ page }) => {
  await openWithPlayers(page)
  await startMoving(page)
  const target = await centreOf(leftBack(page))

  await page.mouse.click(target.x, target.y)

  await expectAt(striker(page), target)
  await expect(page.getByRole('region', { name: 'Striker' })).toBeVisible()
})

test('dragging the player is part of the same move, and dragging another does nothing', async ({ page }) => {
  await openWithPlayers(page)
  await startMoving(page)
  const home = await centreOf(striker(page))
  const leftBackHome = await centreOf(leftBack(page))
  const spot = await spotOnPitch(page, SPOT)

  await drag(page, home, spot)
  await expectAt(striker(page), spot)
  await expect(button(page, 'Done')).toBeVisible()
  await drag(page, await centreOf(leftBack(page)), await spotOnPitch(page, { x: 60, y: 60 }))
  await expectAt(leftBack(page), leftBackHome)
  await expectAt(striker(page), spot)
  await button(page, 'Cancel').click()

  await expectAt(striker(page), home)
})

test('Escape during that drag cancels the whole move, and focus goes back to Move', async ({ page }) => {
  await openWithPlayers(page)
  await startMoving(page)
  const home = await centreOf(striker(page))
  await button(page, 'Move down').click()
  const from = await centreOf(striker(page))
  const spot = await spotOnPitch(page, SPOT)

  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  await page.mouse.move(spot.x, spot.y, { steps: 5 })
  await page.keyboard.press('Escape')
  await page.mouse.up()

  await expectAt(striker(page), home)
  await expect(button(page, 'Move')).toBeFocused()
})

const waysToPutBack = [
  { way: 'Cancel', leave: (page: Page) => button(page, 'Cancel').click(), focused: 'Move' },
  { way: 'Escape', leave: (page: Page) => page.keyboard.press('Escape'), focused: 'Move' },
]

for (const { way, leave, focused } of waysToPutBack) {
  test(`${way} puts the player back, and focus goes to the ${focused} button`, async ({ page }) => {
    await openWithPlayers(page)
    await startMoving(page)
    const home = await centreOf(striker(page))
    await button(page, 'Move down').click()

    await leave(page)

    await expectAt(striker(page), home)
    await expect(button(page, focused)).toBeFocused()
  })
}

test('Enter on the player finishes the move', async ({ page }) => {
  await openWithPlayers(page)
  await startMoving(page)
  await button(page, 'Move down').click()
  const moved = await readSpotOnPitch(striker(page))
  await striker(page).focus()

  await page.keyboard.press('Enter')

  await expect(button(page, 'Move')).toBeVisible()
  await expect(button(page, 'Undo')).not.toHaveAttribute('aria-disabled')
  expect(await readSpotOnPitch(striker(page))).toBe(moved)
})

test('an interrupted drag goes back to where it began, and the panel stays open', async ({ page }) => {
  await openWithPlayers(page)
  await startMoving(page)
  await button(page, 'Move down').click()
  const beforeDrag = await readSpotOnPitch(striker(page))
  const from = await centreOf(striker(page))
  const spot = await spotOnPitch(page, SPOT)
  await pitch(page).evaluate((drawing) => {
    drawing.addEventListener('pointerdown', (event) => {
      if (event instanceof PointerEvent) drawing.setAttribute('data-test-pointer', String(event.pointerId))
    })
  })
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  await page.mouse.move(spot.x, spot.y, { steps: 5 })
  await expectAt(striker(page), spot)

  const pointerId = Number(await pitch(page).getAttribute('data-test-pointer'))
  await pitch(page).dispatchEvent('pointercancel', { pointerId, isPrimary: true })
  await page.mouse.up()

  expect(await readSpotOnPitch(striker(page))).toBe(beforeDrag)
  await expect(button(page, 'Done')).toBeVisible()
})

test('closing the panel puts the player back', async ({ page }) => {
  await openWithPlayers(page)
  await startMoving(page)
  const home = await readSpotOnPitch(striker(page))
  await button(page, 'Move down').click()

  await button(page, 'Close').click()

  await expect(page.getByRole('region')).toHaveCount(0)
  expect(await readSpotOnPitch(striker(page))).toBe(home)
})

test('the pointer is a hand over the whole pitch while moving', async ({ page }) => {
  await openWithPlayers(page)
  const drawing = pitch(page)
  await expect(drawing).toHaveCSS('cursor', 'auto')

  await startMoving(page)

  await expect(drawing).toHaveCSS('cursor', 'pointer')
})

test('FM mode has no Move button', async ({ page }) => {
  await openWithPlayers(page, '/fm')

  await striker(page).click()

  await expect(page.getByRole('region')).toBeVisible()
  await expect(button(page, 'Move')).toHaveCount(0)
})

for (const { name, width, height } of windows) {
  test(`the pitch and the move panel fit on ${name}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await openWithPlayers(page)

    await startMoving(page)

    await expect(page.getByRole('region')).toBeInViewport({ ratio: 0.99 })
    const overflow = await page.evaluate(() => {
      const { scrollWidth, clientWidth, scrollHeight, clientHeight } = document.documentElement

      return { sideways: scrollWidth - clientWidth, down: scrollHeight - clientHeight }
    })
    expect(overflow).toEqual({ sideways: 0, down: 0 })
  })
}

const wideAndShort = [
  { name: 'a phone held sideways', width: 844, height: 390 },
  { name: 'the narrowest window with the panel in one row', width: 560, height: 390 },
]

for (const { name, width, height } of wideAndShort) {
  test(`on ${name} the panel is one row, and covers less than a third of it`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await openWithPlayers(page)
    await striker(page).click()
    const panel = page.getByRole('region')
    const field = await boxOf(page.getByRole('textbox', { name: 'Name' }))
    const move = await boxOf(button(page, 'Move'))

    expect(move.x).toBeGreaterThanOrEqual(field.x + field.width)
    expect(move.y + move.height / 2).toBeCloseTo(field.y + field.height / 2, 0)
    expect((await boxOf(panel)).height).toBeLessThan(height / 3)

    await button(page, 'Move').click()
    const words = await boxOf(page.getByText('Choose a spot on the pitch, or use the arrows.'))
    const leftArrow = await boxOf(button(page, 'Move left'))

    expect(leftArrow.x).toBeGreaterThanOrEqual(words.x + words.width)
    expect((await boxOf(panel)).height).toBeLessThan(height / 3)
    await expect(button(page, 'Close')).toBeInViewport({ ratio: 1 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)
  })
}

test('a short window too narrow for one row keeps Move under the name', async ({ page }) => {
  await page.setViewportSize({ width: 559, height: 390 })
  await openWithPlayers(page)

  await striker(page).click()

  const field = await boxOf(page.getByRole('textbox', { name: 'Name' }))
  expect((await boxOf(button(page, 'Move'))).y).toBeGreaterThanOrEqual(field.y + field.height)
})

test('in a window under 500px tall the page follows the player moved by the arrows', async ({ page }) => {
  await page.setViewportSize(SHORT)
  await openWithPlayers(page)
  await startMoving(page)
  await expectArrowsAbovePanel(page)

  for (let press = 0; press < 5; press += 1) await page.keyboard.press('Shift+ArrowDown')
  await expectAbovePanel(page, striker(page))
  await expectArrowsAbovePanel(page)

  for (let press = 0; press < 8; press += 1) await page.keyboard.press('Shift+ArrowUp')
  await expect(striker(page)).toBeInViewport({ ratio: 0.99 })
  await expectArrowsAbovePanel(page)
})

test('there are no accessibility problems while moving', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openWithPlayers(page)
  await startMoving(page)

  const { violations } = await new AxeBuilder({ page }).analyze()

  expect(violations).toEqual([])
})

test.describe('on a touch screen', () => {
  test.use({ hasTouch: true })

  test('a tap on the pitch moves the player there', async ({ page }) => {
    await openWithPlayers(page)
    await striker(page).tap()
    await button(page, 'Move').tap()
    const spot = await spotOnPitch(page, SPOT)

    await page.touchscreen.tap(spot.x, spot.y)

    await expectAt(striker(page), spot)
  })
})
