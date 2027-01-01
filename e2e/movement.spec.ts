import { expect, test, type Page } from '@playwright/test'

const DURATION = 750
const HALFWAY = DURATION / 2
const SLOWED_DURATION = 8000
// A slowed player covers a few pixels between two reads, while a jump would be dozens
const MOST_DRIFT = 12

type Drawn = { id: string; x: number; y: number; opacity: number }

async function openOnDesktop(page: Page, path: string) {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto(path)
  await expect(page.getByRole('group', { name: 'Pitch' })).toBeVisible()
}

async function choose(page: Page, formationName: string) {
  await page.getByRole('group', { name: 'My team' }).getByRole('button', { name: formationName, exact: true }).click()
}

async function chooseFromList(page: Page, formationName: string) {
  await choose(page, 'More')
  await page.getByRole('option', { name: formationName, exact: true }).click()
}

function pitch(page: Page) {
  return page.getByRole('group', { name: 'Pitch' })
}

function readPlayers(page: Page): Promise<Drawn[]> {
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

function pauseTransitionsAsTheyStart(page: Page) {
  return pitch(page).evaluate((drawing) => {
    drawing.addEventListener('transitionrun', () => drawing.getAnimations({ subtree: true }).forEach((animation) => animation.pause()))
  })
}

async function seekTransitions(page: Page, time: number) {
  await expect
    .poll(() =>
      pitch(page).evaluate((drawing) => {
        const animations = drawing.getAnimations({ subtree: true })

        return animations.length > 0 && animations.every(({ playState }) => playState === 'paused')
      }),
    )
    .toBe(true)
  await pitch(page).evaluate((drawing, currentTime) => {
    for (const animation of drawing.getAnimations({ subtree: true })) {
      animation.currentTime = currentTime
    }
  }, time)
}

function finishTransitions(page: Page) {
  return pitch(page).evaluate((drawing) => drawing.getAnimations({ subtree: true }).forEach((animation) => animation.finish()))
}

function listDurations(page: Page) {
  return pitch(page).evaluate((drawing) => [
    ...new Set(drawing.getAnimations({ subtree: true }).map((animation) => animation.effect?.getTiming().duration)),
  ])
}

function expectSameSpots(actual: Drawn[], expected: Drawn[]) {
  expect(actual.map(({ id }) => id)).toEqual(expected.map(({ id }) => id))
  for (const [playerIndex, player] of actual.entries()) {
    expect(player.x).toBeCloseTo(expected[playerIndex]?.x ?? 0, 0)
    expect(player.y).toBeCloseTo(expected[playerIndex]?.y ?? 0, 0)
  }
}

function listSpotsWhoeverStandsThere(players: Drawn[]): Drawn[] {
  return players
    .map((player) => ({ ...player, id: '', x: Math.round(player.x), y: Math.round(player.y) }))
    .toSorted((first, second) => first.x - second.x || first.y - second.y)
}

function findHalfway(from: Drawn[], to: Drawn[]): Drawn[] {
  return from.map((player, playerIndex) => ({
    ...player,
    x: (player.x + (to[playerIndex]?.x ?? 0)) / 2,
    y: (player.y + (to[playerIndex]?.y ?? 0)) / 2,
  }))
}

function findFurthestMove(from: Drawn[], to: Drawn[]): number {
  return Math.max(...from.map((player, playerIndex) => Math.hypot(player.x - (to[playerIndex]?.x ?? 0), player.y - (to[playerIndex]?.y ?? 0))))
}

function countMoved(from: Drawn[], to: Drawn[]): number {
  return from.filter((player, playerIndex) => Math.hypot(player.x - (to[playerIndex]?.x ?? 0), player.y - (to[playerIndex]?.y ?? 0)) > 1).length
}

test('players move to a new formation over 0.75 seconds', async ({ page }) => {
  await openOnDesktop(page, '/fm')
  const before = await readPlayers(page)
  await pauseTransitionsAsTheyStart(page)

  await chooseFromList(page, '4-4-2')
  await seekTransitions(page, HALFWAY)

  expect(await listDurations(page)).toEqual([DURATION])
  const halfway = await readPlayers(page)
  await finishTransitions(page)
  const after = await readPlayers(page)
  expect(countMoved(before, after)).toBeGreaterThan(0)
  expectSameSpots(halfway, findHalfway(before, after))
})

test('a second change halfway through starts from where the players are', async ({ page }) => {
  await openOnDesktop(page, '/fm')
  await page.addStyleTag({ content: `svg { --transition-duration: ${SLOWED_DURATION}ms !important; }` })
  const before = await readPlayers(page)
  await chooseFromList(page, '4-4-2')
  await page.waitForTimeout(SLOWED_DURATION / 2)
  const justBefore = await readPlayers(page)

  await choose(page, '4-3-3')

  const justAfter = await readPlayers(page)
  expect(findFurthestMove(before, justBefore)).toBeGreaterThan(3 * MOST_DRIFT)
  expect(findFurthestMove(justBefore, justAfter)).toBeLessThan(MOST_DRIFT)
  await finishTransitions(page)
  expectSameSpots(listSpotsWhoeverStandsThere(await readPlayers(page)), listSpotsWhoeverStandsThere(before))
})

test('players fade in when they appear and fade out when they leave', async ({ page }) => {
  await openOnDesktop(page, '/')
  await pauseTransitionsAsTheyStart(page)

  await choose(page, '4-3-3')
  await seekTransitions(page, HALFWAY)

  const appearing = await readPlayers(page)
  expect(appearing).toHaveLength(10)
  for (const { opacity } of appearing) {
    expect(opacity).toBeCloseTo(0.5, 1)
  }
  await finishTransitions(page)

  await page.getByRole('button', { name: 'Undo' }).click()
  await seekTransitions(page, HALFWAY)

  const leaving = await readPlayers(page)
  expect(leaving).toHaveLength(10)
  for (const { opacity } of leaving) {
    expect(opacity).toBeCloseTo(0.5, 1)
  }
  await expect(page.locator('[data-player]')).toHaveCount(0)
})

test('with reduced motion, players are at their new spots straight away', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openOnDesktop(page, '/fm')
  const before = await readPlayers(page)

  await chooseFromList(page, '4-4-2')

  const straightAway = await readPlayers(page)
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
  await page.waitForTimeout(DURATION)
  expect(countMoved(before, straightAway)).toBeGreaterThan(0)
  expectSameSpots(straightAway, await readPlayers(page))
})

test('with reduced motion, players appear and disappear with no fade', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openOnDesktop(page, '/')

  await choose(page, '4-3-3')

  expect((await readPlayers(page)).map(({ opacity }) => opacity)).toEqual(Array.from({ length: 10 }, () => 1))
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.locator('[data-player]:not([aria-hidden])')).toHaveCount(0)
  for (const { opacity } of await readPlayers(page)) {
    expect(opacity).toBe(0)
  }
})
