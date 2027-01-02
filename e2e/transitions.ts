import { expect, type Page } from '@playwright/test'

export type Drawn = { id: string; x: number; y: number; opacity: number }

function pitchDrawing(page: Page) {
  return page.locator('svg[aria-label^="Pitch"]')
}

export function readPlayers(page: Page): Promise<Drawn[]> {
  return page.locator('[data-player]').evaluateAll((players) =>
    players.map((player) => {
      const { x, y, width, height } = player.getBoundingClientRect()

      return {
        id: player.getAttribute('data-player') ?? '',
        x: x + width / 2,
        y: y + height / 2,
        opacity: Number(getComputedStyle(player).opacity),
      }
    }),
  )
}

export function pauseTransitionsAsTheyStart(page: Page) {
  return pitchDrawing(page).evaluate((drawing) => {
    drawing.addEventListener('transitionrun', () => drawing.getAnimations({ subtree: true }).forEach((animation) => animation.pause()))
  })
}

export async function seekTransitions(page: Page, time: number) {
  await expect
    .poll(() =>
      pitchDrawing(page).evaluate((drawing) => {
        const animations = drawing.getAnimations({ subtree: true })

        return animations.length > 0 && animations.every(({ playState }) => playState === 'paused')
      }),
    )
    .toBe(true)
  await setTransitionTimes(page, time)
}

export async function skipRunningTransitionsTo(page: Page, time: number) {
  await expect.poll(() => pitchDrawing(page).evaluate((drawing) => drawing.getAnimations({ subtree: true }).length)).toBeGreaterThan(0)
  await setTransitionTimes(page, time)
}

function setTransitionTimes(page: Page, time: number) {
  return pitchDrawing(page).evaluate((drawing, currentTime) => {
    for (const animation of drawing.getAnimations({ subtree: true })) {
      animation.currentTime = currentTime
    }
  }, time)
}

export function finishTransitions(page: Page) {
  return pitchDrawing(page).evaluate((drawing) => drawing.getAnimations({ subtree: true }).forEach((animation) => animation.finish()))
}

export function listDurations(page: Page) {
  return pitchDrawing(page).evaluate((drawing) => [
    ...new Set(drawing.getAnimations({ subtree: true }).map((animation) => animation.effect?.getTiming().duration)),
  ])
}
