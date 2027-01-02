import { expect, test, type Locator, type Page } from '@playwright/test'

const windows = [
  { device: 'mobile', width: 390, height: 844, playerShare: 0.063 },
  { device: 'a window 1199px wide', width: 1199, height: 900, playerShare: 0.063 },
  { device: 'a window 1200px wide', width: 1200, height: 900, playerShare: 0.053 },
  { device: 'desktop', width: 1440, height: 900, playerShare: 0.053 },
]
const BALL_SHARE = 0.04

async function measureWidthOnScreen(shape: Locator, { countsStroke }: { countsStroke: boolean }): Promise<number> {
  return shape.evaluate((element: SVGGraphicsElement, isStrokeCounted) => {
    const stroke = isStrokeCounted ? Number.parseFloat(getComputedStyle(element).strokeWidth) : 0

    return (element.getBBox().width + stroke) * (element.getScreenCTM()?.a ?? 0)
  }, countsStroke)
}

async function measureShare(page: Page, shape: Locator): Promise<number> {
  const size = await measureWidthOnScreen(shape, { countsStroke: true })
  const pitchWidth = await measureWidthOnScreen(page.getByTestId('touchlines'), { countsStroke: false })

  return size / pitchWidth
}

for (const { device, width, height, playerShare } of windows) {
  test(`players and the ball are their share of the pitch width on ${device}`, async ({ page }) => {
    await page.setViewportSize({ width, height })

    await page.goto('/fm')
    const circles = page.locator('[data-player] > g > circle')
    await expect(circles).toHaveCount(11)
    expect(await measureShare(page, circles.first())).toBeCloseTo(playerShare, 4)
    expect(await measureShare(page, circles.last())).toBeCloseTo(playerShare, 4)

    await page.goto('/')
    expect(await measureShare(page, page.locator('[data-testid="ball"] > g > circle'))).toBeCloseTo(BALL_SHARE, 4)
  })
}

test('FM mode shows my team in my colours, with a gold goalkeeper and no ball', async ({ page }) => {
  await page.goto('/fm')

  const circles = page.locator('[data-player] > g > circle')
  const labels = page.locator('[data-player] text')

  await expect(circles.first()).toHaveCSS('fill', 'rgb(197, 143, 53)')
  await expect(labels.first()).toHaveText('GK')
  await expect(labels.first()).toHaveCSS('fill', 'rgb(28, 20, 5)')
  await expect(circles.last()).toHaveCSS('fill', 'rgb(31, 63, 122)')
  await expect(circles.last()).toHaveCSS('stroke', 'rgb(255, 255, 255)')
  await expect(labels.last()).toHaveCSS('fill', 'rgb(255, 255, 255)')
  await expect(page.getByTestId('ball')).toHaveCount(0)
})

test('Normal mode shows an empty pitch with the ball on the centre spot', async ({ page }) => {
  await page.goto('/')

  const ball = await page.getByTestId('ball').boundingBox()
  const pitch = await page.getByTestId('touchlines').boundingBox()
  if (!ball || !pitch) {
    throw new Error('The ball or the pitch is not on screen')
  }

  await expect(page.locator('[data-player]')).toHaveCount(0)
  expect(ball.x + ball.width / 2).toBeCloseTo(pitch.x + pitch.width / 2, 0)
  expect(ball.y + ball.height / 2).toBeCloseTo(pitch.y + pitch.height / 2, 0)
})
