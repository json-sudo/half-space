import { expect, type Locator, type Page } from '@playwright/test'

export async function boxOf(locator: Locator) {
  const box = await locator.boundingBox()
  if (!box) {
    throw new Error('Nothing is on screen to measure')
  }
  return box
}

export function scrollToPutNearBottom(player: Locator) {
  return player.evaluate((element) => {
    const { top, height } = element.getBoundingClientRect()
    window.scrollBy(0, top + height / 2 - (window.innerHeight - 40))
  })
}

async function readDrawnBottom(page: Page, player: Locator) {
  const id = await player.getAttribute('data-player')

  return page.locator(`[data-player="${id}"] circle, [data-raised-copy="${id}"][data-raised] circle`).evaluateAll((circles) =>
    Math.max(
      ...circles.map((circle) => {
        const scale = circle instanceof SVGGraphicsElement ? (circle.getScreenCTM()?.a ?? 0) : 0
        const lineWidth = Number.parseFloat(getComputedStyle(circle).strokeWidth) * scale

        return circle.getBoundingClientRect().bottom + lineWidth / 2
      }),
    ),
  )
}

export async function expectAbovePanel(page: Page, player: Locator) {
  await expect(async () => {
    const panelBox = await boxOf(page.getByRole('region'))
    expect(await readDrawnBottom(page, player)).toBeLessThanOrEqual(panelBox.y + 1)
  }).toPass({ timeout: 2000 })
}
