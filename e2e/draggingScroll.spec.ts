import { expect, test, type Page } from '@playwright/test'
import { centreOf, expectAt, openWithPlayers, pickUp, readScrollY, striker } from './drag'
import { boxOf, expectAbovePanel } from './panel'

const SHORT = { width: 844, height: 499 }
const NEAR_EDGE = 10
// Further from an edge than the 48px where scrolling starts
const CLEAR_OF_EDGE = 80
const LONG_ENOUGH_TO_SCROLL = 300
const FAR_DOWN = 200

test.use({ viewport: SHORT })

function readMostScroll(page: Page) {
  return page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight)
}

async function expectNoScrolling(page: Page) {
  const before = await readScrollY(page)
  await page.waitForTimeout(LONG_ENOUGH_TO_SCROLL)
  expect(await readScrollY(page)).toBe(before)
}

test('a player held near the bottom or the top scrolls the page, and stays under the pointer', async ({ page }) => {
  await openWithPlayers(page)
  const from = await centreOf(striker(page))
  const middle = { x: from.x, y: SHORT.height / 2 }

  await pickUp(page, from, middle)
  await expectNoScrolling(page)

  await page.mouse.move(from.x, SHORT.height - NEAR_EDGE)
  await expect.poll(() => readScrollY(page)).toBeGreaterThan(FAR_DOWN)

  await page.mouse.move(middle.x, middle.y)
  await expectNoScrolling(page)
  await expectAt(striker(page), middle)

  await page.mouse.move(from.x, NEAR_EDGE)
  await expect.poll(() => readScrollY(page)).toBe(0)

  await page.mouse.move(middle.x, middle.y)
  await page.mouse.up()
  await expectAt(striker(page), middle)
})

test('the page scrolls to its end under a player held at the bottom', async ({ page }) => {
  await openWithPlayers(page)
  const from = await centreOf(striker(page))

  await pickUp(page, from, { x: from.x, y: SHORT.height - NEAR_EDGE })

  const most = await readMostScroll(page)
  await expect.poll(() => readScrollY(page), { timeout: 10_000 }).toBeGreaterThan(most - 1)
  await page.mouse.up()
  await expect(striker(page)).toHaveAccessibleName(/defensive third$/)
})

test('with the panel stuck to the bottom, scrolling starts near the top edge of the panel', async ({ page }) => {
  await openWithPlayers(page)
  await striker(page).click()
  await page.evaluate(() => window.scrollTo(0, 0))
  const panelTop = (await boxOf(page.getByRole('region'))).y
  const from = await centreOf(striker(page))

  await pickUp(page, from, { x: from.x, y: panelTop - CLEAR_OF_EDGE })
  await expectNoScrolling(page)
  await page.mouse.move(from.x, panelTop - NEAR_EDGE)
  await expect.poll(() => readScrollY(page)).toBeGreaterThan(0)
  await page.mouse.up()

  await expectAbovePanel(page, striker(page))
})
