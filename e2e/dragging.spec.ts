import { expect, test, type Page } from '@playwright/test'
import {
  ball,
  centreOf,
  countAnimations,
  drag,
  expectAt,
  focusRingOf,
  leftBack,
  offsetBy,
  openWithPlayers,
  pickUp,
  pitch,
  readNameEdges,
  spotOnPitch,
  striker,
} from './drag'
import { boxOf } from './panel'
import { finishTransitions, pauseTransitionsAsTheyStart, seekTransitions, skipRunningTransitionsTo } from './transitions'

const DURATION = 750
// So long that players barely creep between two reads, however slow the machine is
const SLOWED_DURATION = 600_000
const MOST_DRIFT = 12
// Outside a player's shape at every size tested, and within the 22px that still picks them
const BESIDE_A_PLAYER = 18
const BEYOND_REACH = 26
const SUBPIXEL = 1

const lines = [
  { line: 'the left touchline', at: { x: 0, y: 55 }, zone: /, left, middle third$/ },
  { line: 'the right touchline', at: { x: 100, y: 55 }, zone: /, right, middle third$/ },
  { line: 'my goal line', at: { x: 50, y: 0 }, zone: /, centre, defensive third$/ },
  { line: 'the other goal line', at: { x: 50, y: 100 }, zone: /, centre, final third$/ },
]

for (const { line, at, zone } of lines) {
  test(`a player dropped on ${line} stays on it`, async ({ page }) => {
    await openWithPlayers(page)
    const target = await spotOnPitch(page, at)

    await drag(page, await centreOf(striker(page)), target)

    await expect(striker(page)).toHaveAccessibleName(zone)
    await expectAt(striker(page), target)
    expect(await countAnimations(striker(page))).toBe(0)
  })
}

const drops = [
  { where: 'beside the pitch', pointer: async (page: Page) => ({ x: 1, y: (await spotOnPitch(page, { x: 0, y: 55 })).y }), lands: { x: 0, y: 55 } },
  { where: 'past a corner', pointer: () => Promise.resolve({ x: 1, y: 1 }), lands: { x: 0, y: 100 } },
]

for (const { where, pointer, lands } of drops) {
  test(`a player dropped ${where} lands on the nearest spot on the lines`, async ({ page }) => {
    await openWithPlayers(page)

    await drag(page, await centreOf(striker(page)), await pointer(page))

    await expectAt(striker(page), await spotOnPitch(page, lands))
  })
}

test('a press beside a player picks them, and they keep their distance from the pointer', async ({ page }) => {
  await openWithPlayers(page)
  const beside = offsetBy(await centreOf(striker(page)), BESIDE_A_PLAYER, 0)
  const target = await spotOnPitch(page, { x: 30, y: 40 })

  await drag(page, beside, target)

  await expectAt(striker(page), offsetBy(target, -BESIDE_A_PLAYER, 0))
})

test('a press beyond reach picks nobody', async ({ page }) => {
  await openWithPlayers(page)
  const home = await centreOf(striker(page))

  await drag(page, offsetBy(home, BEYOND_REACH, 0), await spotOnPitch(page, { x: 30, y: 40 }))

  await expectAt(striker(page), home)
})

test('a tap selects and a drag does not', async ({ page }) => {
  await openWithPlayers(page)
  const home = await centreOf(striker(page))

  await drag(page, home, await spotOnPitch(page, { x: 30, y: 40 }))
  await expect(page.getByRole('region')).toHaveCount(0)

  const left = await centreOf(leftBack(page))
  await drag(page, left, offsetBy(left, 3, 0))
  await expect(page.getByRole('region', { name: 'Left back' })).toBeVisible()
})

test('the dragged player is focused with no keyboard ring, and the pointer is a closed hand', async ({ page }) => {
  await openWithPlayers(page)
  const home = await centreOf(striker(page))

  await page.mouse.move(home.x + BESIDE_A_PLAYER, home.y)
  await expect(pitch(page)).toHaveCSS('cursor', 'pointer')
  await pickUp(page, home, await spotOnPitch(page, { x: 30, y: 40 }))
  await expect(pitch(page)).toHaveCSS('cursor', 'grabbing')
  await page.mouse.up()

  await expect(striker(page)).toBeFocused()
  await expect(await focusRingOf(striker(page))).toBeHidden()
  await expect(striker(page)).toHaveCSS('outline-style', 'none')
})

test('a name being typed is saved when another player is dragged', async ({ page }) => {
  await openWithPlayers(page)
  await striker(page).click()
  await page.getByRole('textbox', { name: 'Name' }).fill('Saka')
  const target = await spotOnPitch(page, { x: 30, y: 40 })

  await drag(page, await centreOf(leftBack(page)), target)

  await expect(striker(page)).toHaveAccessibleName(/^Saka, striker/)
  await expectAt(leftBack(page), target)
})

const nameSpots = [
  { line: 'the left touchline', at: { x: 0, y: 55 }, isAbove: false, flushWith: 'left' },
  { line: 'the right touchline', at: { x: 100, y: 55 }, isAbove: false, flushWith: 'right' },
  { line: 'my goal line', at: { x: 50, y: 0 }, isAbove: true, flushWith: null },
  { line: 'the other goal line', at: { x: 50, y: 100 }, isAbove: false, flushWith: null },
  { line: 'the corner by my goal', at: { x: 100, y: 0 }, isAbove: true, flushWith: 'right' },
]

for (const { line, at, isAbove, flushWith } of nameSpots) {
  test(`the name of a player dropped on ${line} stays on the grass`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await openWithPlayers(page)
    await striker(page).click()
    await page.getByRole('textbox', { name: 'Name' }).fill('Bruno Guimaraes')
    await page.getByRole('textbox', { name: 'Name' }).press('Enter')
    await page.getByRole('button', { name: 'Close' }).click()
    const id = await striker(page).getAttribute('data-player')
    const name = page.locator(`[data-name-text="${id}"]`)

    await drag(page, await centreOf(striker(page)), await spotOnPitch(page, at))

    await expect(async () => {
      const grass = await boxOf(page.getByTestId('grass'))
      const text = await readNameEdges(name)
      const centre = await centreOf(striker(page))
      const edges = { left: grass.x, right: grass.x + grass.width }

      expect(text.left).toBeGreaterThan(edges.left - SUBPIXEL)
      expect(text.right).toBeLessThan(edges.right + SUBPIXEL)
      if (flushWith === 'left') expect(text.left).toBeLessThan(edges.left + SUBPIXEL)
      if (flushWith === 'right') expect(text.right).toBeGreaterThan(edges.right - SUBPIXEL)
      expect(text.baseline < centre.y).toBe(isAbove)
      expect(text.baseline).toBeLessThan(grass.y + grass.height)
    }).toPass({ timeout: 2000 })
  })
}

test('the ball is dragged, and glides back on undo', async ({ page }) => {
  await openWithPlayers(page)
  const home = await centreOf(ball(page))
  const target = await spotOnPitch(page, { x: 25, y: 30 })
  await drag(page, home, target)
  await expectAt(ball(page), target)
  expect(await countAnimations(ball(page))).toBe(0)
  await pauseTransitionsAsTheyStart(page)

  await page.getByRole('button', { name: 'Undo' }).click()
  await seekTransitions(page, DURATION / 2)

  await expectAt(ball(page), { x: (home.x + target.x) / 2, y: (home.y + target.y) / 2 })
  await finishTransitions(page)
  await expectAt(ball(page), home)
})

async function glideStrikerHome(page: Page) {
  await openWithPlayers(page)
  const home = await centreOf(striker(page))
  await drag(page, home, await spotOnPitch(page, { x: 10, y: 20 }))
  await page.addStyleTag({ content: `svg { --transition-duration: ${SLOWED_DURATION}ms !important; }` })
  await page.getByRole('button', { name: 'Undo' }).click()
  await skipRunningTransitionsTo(page, SLOWED_DURATION / 2)

  return { home, drawn: await centreOf(striker(page)) }
}

function distanceBetween(first: { x: number; y: number }, second: { x: number; y: number }) {
  return Math.hypot(first.x - second.x, first.y - second.y)
}

test('a player picked up while gliding stops under the pointer', async ({ page }) => {
  const { home, drawn } = await glideStrikerHome(page)
  expect(distanceBetween(home, drawn)).toBeGreaterThan(3 * MOST_DRIFT)

  await pickUp(page, drawn, offsetBy(drawn, 40, 20))

  const held = await centreOf(striker(page))
  expect(distanceBetween(held, offsetBy(drawn, 40, 20))).toBeLessThan(MOST_DRIFT)
  expect(await countAnimations(striker(page))).toBe(0)
  await page.mouse.up()
})

test('a tap on a gliding player leaves them gliding', async ({ page }) => {
  const { drawn } = await glideStrikerHome(page)

  await page.mouse.click(drawn.x, drawn.y)

  await expect(page.getByRole('region', { name: 'Striker' })).toBeVisible()
  expect(await countAnimations(striker(page))).toBeGreaterThan(0)
})

test('an interrupted drag of a gliding player sends them where the glide was taking them', async ({ page }) => {
  const { home, drawn } = await glideStrikerHome(page)
  await pickUp(page, drawn, offsetBy(drawn, 40, 20))

  await page.keyboard.press('Escape')
  await page.mouse.up()
  await finishTransitions(page)

  await expectAt(striker(page), home)
  await expect(page.getByRole('region')).toHaveCount(0)
})
