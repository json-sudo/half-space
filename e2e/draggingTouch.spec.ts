import { expect, test, type Page } from '@playwright/test'
import { centreOf, drag, expectAt, leftBack, offsetBy, openWithPlayers, readScrollY, type Spot, striker } from './drag'

const SHORT = { width: 844, height: 499 }
const TALL = { width: 844, height: 1600 }
// Where a player's top edge has room for a swipe upwards without nearing an edge that scrolls
const CLEAR_OF_BOTH_EDGES = 180
// Outside a player's shape at every size tested, and within the 22px that still picks them
const BESIDE_A_PLAYER = 18
const SWIPE_LENGTH = 100
const SWIPE_STEPS = 10
// Where the inner dark line of a selected player is drawn, as a share of the player's width
const INNER_LINE_RADIUS = 0.395

test.use({ hasTouch: true })

test('a tap beside a player selects them', async ({ page }) => {
  await openWithPlayers(page)
  const beside = offsetBy(await centreOf(striker(page)), BESIDE_A_PLAYER, 0)

  await page.touchscreen.tap(beside.x, beside.y)

  await expect(page.getByRole('region', { name: 'Striker' })).toBeVisible()
})

async function swipeUpFrom(page: Page, from: Spot) {
  const session = await page.context().newCDPSession(page)
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [from] })
  for (let step = 1; step <= SWIPE_STEPS; step += 1) {
    const touchPoints = [offsetBy(from, 0, (-SWIPE_LENGTH * step) / SWIPE_STEPS)]
    await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints })
  }
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
}

test.describe('a swipe in a short window', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', 'Playwright can only swipe in Chromium')
  test.use({ viewport: SHORT })

  test('on the grass scrolls the page', async ({ page }) => {
    await openWithPlayers(page)
    const grass = await centreOf(striker(page))

    await swipeUpFrom(page, offsetBy(grass, -200, 0))

    await expect.poll(() => readScrollY(page)).toBeGreaterThan(0)
  })

  for (const { where, across } of [
    { where: 'on a player', across: 0 },
    { where: 'beside a player', across: BESIDE_A_PLAYER },
  ]) {
    test(`that starts ${where} moves them, and leaves the page still`, async ({ page }) => {
      await openWithPlayers(page)
      const home = await centreOf(striker(page))

      await swipeUpFrom(page, offsetBy(home, across, 0))

      await expectAt(striker(page), offsetBy(home, 0, -SWIPE_LENGTH))
      expect(await readScrollY(page)).toBe(0)
    })
  }

  test('that starts on a player in FM mode moves nothing', async ({ page }) => {
    await openWithPlayers(page, '/fm')
    const home = await centreOf(striker(page))

    await swipeUpFrom(page, home)

    await page.waitForTimeout(300)
    expect(await readScrollY(page)).toBe(0)
    await expectAt(striker(page), home)
  })

  test('that starts on the dark line of a selected player, under another one just moved, moves them', async ({ page }) => {
    await page.setViewportSize(TALL)
    await openWithPlayers(page)
    await striker(page).click()
    const left = await centreOf(leftBack(page))
    await drag(page, left, offsetBy(left, 40, 0))
    await page.setViewportSize(SHORT)
    await striker(page).evaluate((player, y) => window.scrollBy(0, player.getBoundingClientRect().y - y), CLEAR_OF_BOTH_EDGES)
    const home = await centreOf(striker(page))
    const width = await striker(page)
      .locator('[data-outline]')
      .evaluate((outline) => (outline instanceof SVGGraphicsElement ? (outline.getScreenCTM()?.a ?? 0) * 100 : 0))
    const onLine = offsetBy(home, INNER_LINE_RADIUS * width, 0)
    const pressed = await page.evaluate(({ x, y }) => {
      const element = document.elementFromPoint(x, y)

      return { part: element?.getAttribute('class'), isRaised: Boolean(element?.closest('[data-raised-copy]')) }
    }, onLine)
    expect(pressed).toEqual({ part: expect.stringContaining('selectedLine'), isRaised: false })
    const scrolled = await readScrollY(page)

    await swipeUpFrom(page, onLine)

    await expectAt(striker(page), offsetBy(home, 0, -SWIPE_LENGTH))
    expect(await readScrollY(page)).toBe(scrolled)
  })
})
