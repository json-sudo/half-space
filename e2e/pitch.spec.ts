import { expect, test, type Page } from '@playwright/test'
import { showPitch } from './showPitch'

const PAGE_EDGE_SIDES = 10
const PAGE_EDGE_BOTTOM = 16
// The 105 x 68 metre pitch with its strip of grass
const DRAWING_SHAPE = 73 / 109

const modes = [
  { name: 'Normal mode', path: '/' },
  { name: 'FM mode', path: '/fm' },
]
const windows = [
  { name: 'a phone', width: 390, height: 844 },
  { name: 'a tablet', width: 820, height: 1180 },
  { name: 'a desktop', width: 1440, height: 900 },
  { name: 'a window 500px tall', width: 844, height: 500 },
]

async function openPitch(page: Page, path: string) {
  await page.goto(path)
  if (path === '/' && (page.viewportSize()?.width ?? 0) < 1200) {
    await showPitch(page)
  }
}

async function measure(page: Page) {
  const grass = await page.getByTestId('grass').boundingBox()
  const space = await page.getByRole('group', { name: 'Pitch' }).boundingBox()
  if (!grass || !space) {
    throw new Error('The pitch is not on screen')
  }
  const scrolls = await page.evaluate(() => {
    const { scrollWidth, clientWidth, scrollHeight, clientHeight } = document.documentElement

    return { clientWidth, clientHeight, sideways: scrollWidth - clientWidth, down: scrollHeight - clientHeight }
  })

  return { grass, space, scrolls }
}

for (const mode of modes) {
  for (const { name, width, height } of windows) {
    test(`the whole pitch of ${mode.name} fits on ${name}`, async ({ page }) => {
      await page.setViewportSize({ width, height })
      await openPitch(page, mode.path)

      const { grass, space, scrolls } = await measure(page)

      expect(scrolls.down).toBe(0)
      expect(scrolls.sideways).toBe(0)
      expect(grass.width / grass.height).toBeCloseTo(DRAWING_SHAPE, 2)
      expect(grass.x).toBeGreaterThanOrEqual(0)
      expect(grass.y).toBeGreaterThanOrEqual(0)
      expect(grass.x + grass.width).toBeLessThanOrEqual(scrolls.clientWidth)
      expect(grass.y + grass.height).toBeLessThanOrEqual(scrolls.clientHeight)
      expect(Math.min(space.width - grass.width, space.height - grass.height)).toBeCloseTo(0, 0)
      expect(space.y + space.height).toBeCloseTo(scrolls.clientHeight - PAGE_EDGE_BOTTOM, 0)
    })
  }

  test(`in a window under 500px tall the pitch of ${mode.name} fills the width and the page scrolls`, async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 499 })
    await openPitch(page, mode.path)

    const { grass, scrolls } = await measure(page)

    expect(grass.width).toBeCloseTo(scrolls.clientWidth - 2 * PAGE_EDGE_SIDES, 0)
    expect(grass.width / grass.height).toBeCloseTo(DRAWING_SHAPE, 2)
    expect(scrolls.down).toBeGreaterThan(0)
    expect(scrolls.sideways).toBe(0)
  })
}
