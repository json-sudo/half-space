import { expect, type Locator, type Page } from '@playwright/test'
import { boxOf } from './panel'

// Pointer positions reach some browsers rounded to whole pixels
const MOST_PIXELS_OUT = 1.5
// In the pitch's own units: the width of the grass, and how far it reaches past the lines
const GRASS = { width: 73, pastSides: 2.5, pastEnds: 2 }
const PITCH_SIZE = { width: 68, length: 105 }

export type Spot = { x: number; y: number }

export function pitch(page: Page) {
  return page.getByRole('group', { name: 'Pitch' })
}

export function striker(page: Page) {
  return pitch(page).getByRole('button', { name: /(^Striker, ST|, striker), my team/ })
}

export function leftBack(page: Page) {
  return pitch(page).getByRole('button', { name: /(^Left back, FB|, left back), my team/ })
}

export function ball(page: Page) {
  return page.getByTestId('ball')
}

export async function openWithPlayers(page: Page, path = '/') {
  await page.goto(path)
  if (path === '/') {
    await page.getByRole('group', { name: 'My team', exact: true }).getByRole('button', { name: '4-3-3', exact: true }).click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
  }
  await expect(striker(page)).toBeVisible()
}

export async function centreOf(player: Locator): Promise<Spot> {
  const box = await boxOf(player.locator('[data-outline]').first())

  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}

export async function spotOnPitch(page: Page, { x, y }: Spot): Promise<Spot> {
  const grass = await boxOf(page.getByTestId('grass'))
  const unit = grass.width / GRASS.width

  return {
    x: grass.x + unit * (GRASS.pastSides + (PITCH_SIZE.width * x) / 100),
    y: grass.y + unit * (GRASS.pastEnds + PITCH_SIZE.length * (1 - y / 100)),
  }
}

export function offsetBy({ x, y }: Spot, across: number, down: number): Spot {
  return { x: x + across, y: y + down }
}

export async function pickUp(page: Page, from: Spot, to: Spot) {
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  await page.mouse.move(to.x, to.y, { steps: 5 })
}

export async function drag(page: Page, from: Spot, to: Spot) {
  await pickUp(page, from, to)
  await page.mouse.up()
}

export async function expectAt(player: Locator, spot: Spot) {
  await expect(async () => {
    const centre = await centreOf(player)

    expect(Math.abs(centre.x - spot.x)).toBeLessThanOrEqual(MOST_PIXELS_OUT)
    expect(Math.abs(centre.y - spot.y)).toBeLessThanOrEqual(MOST_PIXELS_OUT)
  }).toPass({ timeout: 2000 })
}

export function readNameEdges(name: Locator) {
  return name.evaluate((text) => {
    const matrix = text instanceof SVGTextElement ? text.getScreenCTM() : null
    if (!(text instanceof SVGTextElement) || !matrix) throw new Error('The name is not drawn')
    const halfWidth = ((text.getComputedTextLength() + Number(text.getAttribute('stroke-width'))) / 2) * matrix.a

    return { left: matrix.e - halfWidth, right: matrix.e + halfWidth, baseline: matrix.f }
  })
}

export function readSpotOnPitch(player: Locator) {
  return player.evaluate((element) => (element instanceof SVGElement ? element.style.transform : ''))
}

export async function focusRingOf(player: Locator) {
  const id = await player.getAttribute('data-player')

  return player.page().locator(`[data-player="${id}"] [data-ring="focus"], [data-raised-copy="${id}"] [data-ring="focus"]`)
}

export function countAnimations(element: Locator) {
  return element.evaluate((drawn) => drawn.getAnimations().length)
}

export function readScrollY(page: Page) {
  return page.evaluate(() => window.scrollY)
}
