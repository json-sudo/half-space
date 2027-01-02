import { AxeBuilder } from '@axe-core/playwright'
import { expect, test, type Locator, type Page } from '@playwright/test'
import { focusRingOf } from './drag'
import { boxOf, expectAbovePanel, scrollToPutNearBottom } from './panel'
import { readPlayers, skipRunningTransitionsTo } from './transitions'

const DESKTOP_WIDTH = 1200
const PHONE = { width: 390, height: 844 }
const DESKTOP = { width: 1440, height: 900 }
const SHORT = { width: 844, height: 499 }
const PAGE_EDGE_BOTTOM = 16
// The 105 x 68 metre pitch with its strip of grass
const DRAWING_SHAPE = 73 / 109
// So long that players barely creep between two reads, however slow the machine is
const SLOWED_DURATION = 600_000
const MOST_DRIFT = 12

const modes = [
  {
    name: 'Normal mode',
    path: '/',
    panelSide: 'left',
    visitingOrder: [
      'Left back',
      'Centre back',
      'Centre back',
      'Right back',
      'Defensive midfielder',
      'Central midfielder',
      'Central midfielder',
      'Left winger',
      'Right winger',
      'Striker',
      'Ball',
    ],
    alike: [
      [1, 2],
      [5, 6],
    ],
  },
  {
    name: 'FM mode',
    path: '/fm',
    panelSide: 'right',
    visitingOrder: [
      'Goalkeeper',
      'Left back',
      'Left centre back',
      'Right centre back',
      'Right back',
      'Defensive midfielder',
      'Left central midfielder',
      'Right central midfielder',
      'Left winger',
      'Right winger',
      'Striker',
    ],
    alike: [],
  },
]
const windows = [
  { name: 'a phone', ...PHONE },
  { name: 'a tablet', width: 820, height: 1180 },
  { name: 'a desktop', ...DESKTOP },
  { name: 'a window 500px tall', width: 844, height: 500 },
]

function pitch(page: Page) {
  return page.getByRole('group', { name: 'Pitch' })
}

function striker(page: Page) {
  return pitch(page).getByRole('button', { name: /^Striker/ })
}

function goalkeeper(page: Page) {
  return pitch(page).getByRole('button', { name: /^Goalkeeper/ })
}

function panel(page: Page, title = 'Striker') {
  return page.getByRole('region', { name: title })
}

function closeButton(page: Page) {
  return panel(page).getByRole('button', { name: 'Close' })
}

async function expectNoKeyboardRing(player: Locator) {
  await expect(await focusRingOf(player)).toBeHidden()
  await expect(player).toHaveCSS('outline-style', 'none')
}

function focusedName(page: Page) {
  return page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? null)
}

function focusedId(page: Page) {
  return page.evaluate(() => document.activeElement?.getAttribute('data-selects') ?? null)
}

function formationButton(page: Page, name: string) {
  return page.getByRole('group', { name: 'My team', exact: true }).getByRole('button', { name, exact: true })
}

async function openWithPlayers(page: Page, path: string) {
  await page.goto(path)
  if (path === '/') {
    await formationButton(page, '4-3-3').click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
  }
  await expect(striker(page)).toBeVisible()
}

async function openAt(page: Page, path: string, size: { width: number; height: number }) {
  await page.setViewportSize(size)
  await openWithPlayers(page, path)
}

async function tabIntoPitch(page: Page) {
  await expect(async () => {
    await page.keyboard.press('Tab')
    expect(await pitch(page).locator(':focus').count()).toBe(1)
  }).toPass({ intervals: [0] })
}

async function visitWithArrows(page: Page, count: number) {
  const visited: (string | null)[] = []
  for (let step = 0; step < count; step += 1) {
    visited.push(await focusedId(page))
    await page.keyboard.press('ArrowRight')
  }

  return visited
}

async function centreOf(locator: Locator) {
  const { x, y, width, height } = await boxOf(locator)

  return { x: x + width / 2, y: y + height / 2 }
}

function readScroll(page: Page) {
  return page.evaluate(() => {
    const { scrollWidth, clientWidth, scrollHeight, clientHeight } = document.documentElement

    return { clientHeight, sideways: scrollWidth - clientWidth, down: scrollHeight - clientHeight, y: window.scrollY }
  })
}

for (const { name: mode, path, panelSide, visitingOrder, alike } of modes) {
  for (const { name, width, height } of windows) {
    test(`the pitch and panel of ${mode} fit on ${name}`, async ({ page }) => {
      await openAt(page, path, { width, height })

      await striker(page).click()

      await expect(panel(page)).toBeInViewport({ ratio: 0.99 })
      const panelBox = await boxOf(panel(page))
      const grass = await boxOf(page.getByTestId('grass'))
      expect(await readScroll(page)).toMatchObject({ down: 0, sideways: 0 })
      expect(grass.width / grass.height).toBeCloseTo(DRAWING_SHAPE, 2)
      expect(grass.y + grass.height).toBeLessThanOrEqual(height)
      if (width < DESKTOP_WIDTH) {
        expect(panelBox.y).toBeGreaterThanOrEqual(grass.y + grass.height)
      } else if (panelSide === 'left') {
        expect(panelBox.x + panelBox.width).toBeLessThanOrEqual(grass.x)
      } else {
        expect(panelBox.x).toBeGreaterThanOrEqual(grass.x + grass.width)
      }
    })
  }

  test(`in a window under 500px tall the panel of ${mode} stays at the bottom of the screen`, async ({ page }) => {
    await openAt(page, path, SHORT)
    await striker(page).click()

    await page.evaluate(() => window.scrollTo(0, 0))
    await expect(panel(page)).toBeInViewport({ ratio: 0.99 })
    const atTop = await boxOf(panel(page))
    const { clientHeight } = await readScroll(page)
    expect(atTop.y + atTop.height).toBeCloseTo(clientHeight, 0)

    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    const atBottom = await boxOf(panel(page))
    const grass = await boxOf(page.getByTestId('grass'))
    expect(atBottom.y + atBottom.height).toBeCloseTo(clientHeight - PAGE_EDGE_BOTTOM, 0)
    expect(atBottom.y).toBeGreaterThanOrEqual(grass.y + grass.height)
    expect((await readScroll(page)).sideways).toBe(0)
  })

  test(`in a window under 500px tall the panel of ${mode} does not hide a player reached by keyboard`, async ({ page }) => {
    await openAt(page, path, SHORT)
    await striker(page).focus()
    await page.keyboard.press('Enter')
    await striker(page).focus()
    await page.keyboard.press('Home')
    const first = page.locator(`[data-player="${await page.locator(':focus').getAttribute('data-player')}"]`)
    await page.keyboard.press('ArrowRight')
    await scrollToPutNearBottom(first)

    await page.keyboard.press('ArrowLeft')

    await expect(first).toBeFocused()
    await expectAbovePanel(page, first)
  })

  test(`in a window under 500px tall the panel of ${mode} does not hide the player who was clicked`, async ({ page }) => {
    await openAt(page, path, SHORT)
    const player = pitch(page).getByRole('button', { name: /^Left back/ })
    await scrollToPutNearBottom(player)

    await player.click()

    await expectAbovePanel(page, player)
  })

  test(`Tab goes into the pitch of ${mode} once, and comes back to the same player`, async ({ page }) => {
    await openWithPlayers(page, path)
    await expect(pitch(page).locator('[tabindex="0"]')).toHaveCount(1)
    await tabIntoPitch(page)
    await page.keyboard.press('ArrowRight')
    const second = await focusedName(page)
    await expect(await focusRingOf(page.locator(':focus'))).toBeVisible()

    await page.keyboard.press('Tab')
    expect(await pitch(page).locator(':focus').count()).toBe(0)
    await page.keyboard.press('Shift+Tab')

    expect(await focusedName(page)).toBe(second)
  })

  test(`the arrow keys, Home and End go round the players of ${mode}`, async ({ page }) => {
    await openWithPlayers(page, path)
    await tabIntoPitch(page)
    const first = await focusedId(page)
    const count = await pitch(page).getByRole('button').count()

    await page.keyboard.press('End')
    const last = await focusedId(page)
    await page.keyboard.press('ArrowDown')
    expect(await focusedId(page)).toBe(first)
    await page.keyboard.press('ArrowUp')
    expect(await focusedId(page)).toBe(last)
    await page.keyboard.press('Home')

    const visited = await visitWithArrows(page, count)
    expect(new Set(visited).size).toBe(count)
    expect(visited.at(-1)).toBe(last)
    expect(await focusedId(page)).toBe(first)
  })

  test(`the arrow keys visit the players of ${mode} from the goalkeeper up, left to right`, async ({ page }) => {
    await openWithPlayers(page, path)
    await tabIntoPitch(page)
    await page.keyboard.press('Home')

    const visited = await visitWithArrows(page, visitingOrder.length)

    const button = (id: string | null | undefined) => pitch(page).locator(`[role="button"][data-selects="${id}"]`)
    const names = await Promise.all(visited.map((id) => button(id).getAttribute('aria-label')))
    expect(names.map((name) => name?.split(',')[0])).toEqual(visitingOrder)
    for (const [left, right] of alike) {
      const leftSpot = await centreOf(button(visited[left!]))
      const rightSpot = await centreOf(button(visited[right!]))
      expect(leftSpot.x).toBeLessThan(rightSpot.x)
    }
  })

  test(`a screen reader swipes through the players of ${mode} in the order of the arrow keys`, async ({ page }) => {
    await openWithPlayers(page, path)
    const buttons = pitch(page).getByRole('button')
    const pageOrder = await buttons.evaluateAll((all) => all.map((button) => button.getAttribute('data-selects')))

    await tabIntoPitch(page)
    await page.keyboard.press('Home')

    expect(pageOrder).toEqual(await visitWithArrows(page, pageOrder.length))
  })

  test(`Enter opens the panel of ${mode}, and Enter on Close goes back to the player`, async ({ page }) => {
    await openWithPlayers(page, path)
    await tabIntoPitch(page)
    await striker(page).focus()

    await page.keyboard.press('Enter')
    await expect(panel(page).getByRole('textbox', { name: 'Name' })).toBeFocused()
    await expect(striker(page)).toHaveAttribute('aria-pressed', 'true')
    await closeButton(page).focus()
    await page.keyboard.press('Enter')

    await expect(panel(page)).toHaveCount(0)
    await expect(striker(page)).toBeFocused()
    await expect(await focusRingOf(striker(page))).toBeVisible()
  })

  test(`${mode} has no accessibility problems with the panel open`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await openWithPlayers(page, path)
    await striker(page).click()
    await expect(panel(page)).toBeVisible()

    const { violations } = await new AxeBuilder({ page }).analyze()

    expect(violations).toEqual([])
  })
}

test('Space on a player does nothing, and does not scroll the page', async ({ page }) => {
  await openAt(page, '/fm', SHORT)
  await goalkeeper(page).focus()
  const { y } = await readScroll(page)

  await page.keyboard.press('Space')

  await expect(page.getByRole('region')).toHaveCount(0)
  expect((await readScroll(page)).y).toBe(y)
})

test('a click selects with no keyboard ring, and so does closing the panel by click', async ({ page }) => {
  await openAt(page, '/fm', DESKTOP)
  const spot = await centreOf(striker(page))

  await striker(page).click()
  await expect(panel(page)).toBeVisible()
  await expect(striker(page)).toBeFocused()
  await expectNoKeyboardRing(striker(page))

  await page.mouse.click(spot.x, spot.y)
  await expect(panel(page)).toBeVisible()
  await expectNoKeyboardRing(striker(page))

  await closeButton(page).click()
  await expect(panel(page)).toHaveCount(0)
  await expect(striker(page)).toBeFocused()
  await expectNoKeyboardRing(striker(page))
})

test.describe('on a touch screen', () => {
  test.use({ hasTouch: true })

  test('a tap selects with no keyboard ring', async ({ page }) => {
    await openAt(page, '/fm', PHONE)

    await striker(page).tap()

    await expect(panel(page)).toBeVisible()
    await expectNoKeyboardRing(striker(page))
  })
})

test('the keys after a click show the ring on the player they reach', async ({ page }) => {
  await openAt(page, '/fm', DESKTOP)
  await striker(page).click()

  await page.keyboard.press('ArrowRight')

  await expect(await focusRingOf(page.locator(':focus'))).toBeVisible()
})

test('a click on empty grass deselects, and a click beside the pitch does not', async ({ page }) => {
  await openAt(page, '/fm', DESKTOP)
  await striker(page).click()

  await pitch(page).click({ position: { x: 5, y: 5 } })
  await expect(panel(page)).toBeVisible()

  await page.getByTestId('grass').click({ position: { x: 5, y: 5 } })
  await expect(panel(page)).toHaveCount(0)
})

test('the selected player is the one drawn on top', async ({ page }) => {
  await openAt(page, '/fm', DESKTOP)
  await striker(page).click()
  const spot = await centreOf(striker(page))
  const id = await striker(page).getAttribute('data-player')

  const topmost = await page.evaluate(
    ({ x, y }) => document.elementFromPoint(x, y)?.closest('[data-raised-copy]')?.getAttribute('data-raised-copy'),
    spot,
  )

  expect(topmost).toBe(id)
  await expect(page.locator('[data-raised-copy]:visible')).toHaveCount(1)
})

test('selecting a player on the move does not cut the move off', async ({ page }) => {
  await openAt(page, '/fm', DESKTOP)
  await page.addStyleTag({ content: `svg { --transition-duration: ${SLOWED_DURATION}ms !important; }` })
  await formationButton(page, 'More').click()
  await page.getByRole('option', { name: '4-4-2', exact: true }).click()
  await skipRunningTransitionsTo(page, SLOWED_DURATION / 2)
  const before = await readPlayers(page)
  const player = pitch(page)
    .getByRole('button', { name: /striker/i })
    .first()

  await player.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('region')).toBeVisible()

  const after = await readPlayers(page)
  for (const [playerIndex, drawn] of after.entries()) {
    expect(Math.hypot(drawn.x - (before[playerIndex]?.x ?? 0), drawn.y - (before[playerIndex]?.y ?? 0))).toBeLessThan(MOST_DRIFT)
  }
  const id = await player.getAttribute('data-player')
  const copy = await centreOf(page.locator(`[data-raised-copy="${id}"]`))
  const original = await centreOf(page.locator(`[data-player="${id}"] circle`).first())
  expect(Math.hypot(copy.x - original.x, copy.y - original.y)).toBeLessThan(MOST_DRIFT)
})

test('a player on the way off is not a button, and a click on them reaches the pitch', async ({ page }) => {
  await openAt(page, '/', DESKTOP)
  await pitch(page)
    .getByRole('button', { name: /^Left back/ })
    .click()
  await page.addStyleTag({ content: `svg { --transition-duration: ${SLOWED_DURATION}ms !important; }` })
  const spot = await centreOf(striker(page))

  await page.getByRole('button', { name: 'Clear' }).click()
  await expect(pitch(page).getByRole('button')).toHaveCount(1)
  await expect(page.getByRole('region')).toHaveCount(0)
  await page.mouse.click(spot.x, spot.y)

  await expect(page.getByRole('region')).toHaveCount(0)
})

test.describe('Escape with something else open', () => {
  const overlays = [
    {
      name: 'the formation list',
      size: DESKTOP,
      open: (page: Page) => formationButton(page, 'More').click(),
      overlay: (page: Page) => page.getByRole('listbox'),
    },
    {
      name: 'the menu',
      size: PHONE,
      open: (page: Page) => page.getByRole('button', { name: 'Menu' }).click(),
      overlay: (page: Page) => page.getByRole('menu'),
    },
    {
      name: 'the controls screen',
      size: PHONE,
      open: (page: Page) => page.getByRole('button', { name: 'Controls' }).click(),
      overlay: (page: Page) => page.getByRole('dialog'),
    },
  ]

  for (const { name, size, open, overlay } of overlays) {
    test(`closes ${name} first, then the panel`, async ({ page }) => {
      await openAt(page, '/fm', size)
      await goalkeeper(page).click()
      await open(page)
      await expect(overlay(page)).toBeVisible()

      await page.keyboard.press('Escape')
      await expect(overlay(page)).toHaveCount(0)
      await expect(panel(page, 'Goalkeeper')).toBeVisible()

      await page.keyboard.press('Escape')
      await expect(panel(page, 'Goalkeeper')).toHaveCount(0)
      await expect(goalkeeper(page)).toBeFocused()
    })
  }
})
