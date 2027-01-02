import { AxeBuilder } from '@axe-core/playwright'
import { expect, test, type Locator, type Page } from '@playwright/test'
import { boxOf, expectAbovePanel, scrollToPutNearBottom } from './panel'

const SHORT = { width: 844, height: 499 }
const TOO_LONG = 'Use a first or last name only'
const FIFTEEN = 'Bruno Guimaraes'
const FAMILY = '\u{1F468}\u200D\u{1F469}\u200D\u{1F467}'
// Long enough to run into the next player's name, and short enough to stay clear of their shape
const NAME_THAT_REACHES = 'W'.repeat(11)
// Full-width characters make the widest name the box takes
const WIDEST_NAME = '\u6F22'.repeat(15)

const modes = [
  { name: 'Normal mode', path: '/' },
  { name: 'FM mode', path: '/fm' },
]

type Box = { x: number; y: number; width: number; height: number }

function pitch(page: Page) {
  return page.getByRole('group', { name: 'Pitch' })
}

function striker(page: Page) {
  return pitch(page).getByRole('button', { name: /(^Striker, ST|, striker), my team/ })
}

function goalkeeper(page: Page) {
  return pitch(page).getByRole('button', { name: /(^Goalkeeper, GK|, goalkeeper), my team/ })
}

function playerAt(page: Page, position: string) {
  return pitch(page).getByRole('button', { name: new RegExp(`(^${position},|, ${position},)`, 'i') })
}

function nameBox(page: Page) {
  return page.getByRole('textbox', { name: 'Name' })
}

function message(page: Page) {
  return page.getByRole('region').getByText(TOO_LONG)
}

async function openWithPlayers(page: Page, path: string) {
  await page.goto(path)
  if (path === '/') {
    await page.getByRole('group', { name: 'My team', exact: true }).getByRole('button', { name: '4-3-3', exact: true }).click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
  }
  await expect(striker(page)).toBeVisible()
}

async function typeStrikerName(page: Page, path: string, name: string) {
  await openWithPlayers(page, path)
  await striker(page).click()
  await nameBox(page).click()
  await page.keyboard.type(name)
}

async function nameByClick(page: Page, player: Locator, name: string) {
  await player.click()
  await nameBox(page).fill(name)
  await nameBox(page).press('Enter')
}

async function partsOf(page: Page, player: Locator) {
  const id = await player.getAttribute('data-player')

  return { shape: page.locator(`[data-player="${id}"] circle`).first(), name: page.locator(`[data-name-text="${id}"]`) }
}

function doOverlap(first: Box, second: Box) {
  return (
    first.x < second.x + second.width && second.x < first.x + first.width && first.y < second.y + second.height && second.y < first.y + first.height
  )
}

for (const { name: mode, path } of modes) {
  test(`a name typed by keyboard in ${mode} is saved on Enter, and shown under the player`, async ({ page }) => {
    await openWithPlayers(page, path)
    await striker(page).focus()

    await page.keyboard.press('Enter')
    await expect(nameBox(page)).toBeFocused()
    await page.keyboard.type('Saka')
    await page.keyboard.press('Enter')

    await expect(striker(page)).toBeFocused()
    await expect(striker(page)).toHaveAccessibleName(/^Saka, striker/)
    await expect(nameBox(page)).toHaveValue('Saka')
    const { shape, name } = await partsOf(page, striker(page))
    await expect(name).toHaveText('Saka')
    await expect(async () => {
      expect((await boxOf(name)).y).toBeGreaterThan((await boxOf(shape)).y + (await boxOf(shape)).height / 2)
    }).toPass()
  })
}

const waysOfLeaving = [
  { way: 'the close button', leave: (page: Page) => page.getByRole('button', { name: 'Close' }).click() },
  { way: 'the grass', leave: (page: Page) => page.getByTestId('grass').click({ position: { x: 5, y: 5 } }) },
  {
    way: 'another player',
    leave: (page: Page) =>
      pitch(page)
        .getByRole('button', { name: /^Left back/ })
        .click(),
  },
  {
    way: 'the other mode and back',
    leave: async (page: Page) => {
      await page.getByRole('link', { name: 'FM mode' }).click()
      await page.getByRole('link', { name: 'Normal mode' }).click()
    },
  },
]

for (const { way, leave } of waysOfLeaving) {
  test(`a name is saved on leaving the box for ${way}`, async ({ page }) => {
    await typeStrikerName(page, '/', 'Saka')

    await leave(page)

    await expect(striker(page)).toHaveAccessibleName(/^Saka, striker/)
  })
}

test.describe('on a touch screen', () => {
  test.use({ hasTouch: true })

  for (const { way, leave } of [
    { way: 'the close button', leave: (page: Page) => page.getByRole('button', { name: 'Close' }).tap() },
    { way: 'the grass', leave: (page: Page) => page.getByTestId('grass').tap({ position: { x: 5, y: 5 } }) },
  ]) {
    test(`a name is saved on a tap on ${way}`, async ({ page }) => {
      await typeStrikerName(page, '/fm', 'Saka')

      await leave(page)

      await expect(striker(page)).toHaveAccessibleName(/^Saka, striker/)
    })
  }
})

test('Escape brings the old name back, and then closes the panel', async ({ page }) => {
  await typeStrikerName(page, '/fm', 'Saka')

  await page.keyboard.press('Escape')
  await expect(nameBox(page)).toHaveValue('')
  await expect(nameBox(page)).toBeFocused()
  await page.keyboard.press('Escape')

  await expect(page.getByRole('region')).toHaveCount(0)
  await expect(striker(page)).toBeFocused()
  await expect(striker(page)).toHaveAccessibleName(/^Striker/)
})

test('the box takes 15 characters, typed or pasted, and says why', async ({ page }) => {
  await typeStrikerName(page, '/fm', FIFTEEN)
  await expect(message(page)).toHaveCount(0)

  await page.keyboard.type('x')
  await expect(nameBox(page)).toHaveValue(FIFTEEN)
  await expect(message(page)).toBeVisible()
  await expect(nameBox(page)).toHaveAccessibleDescription(TOO_LONG)
  await page.keyboard.press('Backspace')
  await expect(message(page)).toHaveCount(0)

  await nameBox(page).selectText()
  await page.keyboard.insertText('Alexander Oxlade-Chamberlain')
  await expect(nameBox(page)).toHaveValue('Alexander Oxlad')
  await expect(message(page)).toBeVisible()

  await nameBox(page).selectText()
  await page.keyboard.insertText(FAMILY.repeat(16))
  await expect(nameBox(page)).toHaveValue(FAMILY.repeat(15))
})

test('a character left out of the middle leaves the caret where it was', async ({ page }) => {
  await typeStrikerName(page, '/fm', FIFTEEN)
  await nameBox(page).evaluate((box: HTMLInputElement) => box.setSelectionRange(5, 5))

  await page.keyboard.type('x')
  await page.keyboard.press('Delete')

  await expect(nameBox(page)).toHaveValue('BrunoGuimaraes')
})

test('the panel has no accessibility problems with the message showing', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await typeStrikerName(page, '/fm', `${FIFTEEN}x`)
  await expect(message(page)).toBeVisible()

  const { violations } = await new AxeBuilder({ page }).analyze()

  expect(violations).toEqual([])
})

test('in a window under 500px tall the message does not push the panel over the player', async ({ page }) => {
  await page.setViewportSize(SHORT)
  await openWithPlayers(page, '/fm')
  await scrollToPutNearBottom(goalkeeper(page))
  await goalkeeper(page).click()
  await expectAbovePanel(page, goalkeeper(page))
  await nameBox(page).click()

  await page.keyboard.type(`${FIFTEEN}x`)

  await expect(message(page)).toBeVisible()
  await expectAbovePanel(page, goalkeeper(page))
})

test('a name that would run into another moves above its player, and the others stay', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/fm')
  if (await page.getByRole('button', { name: 'Controls' }).isVisible()) await page.getByRole('button', { name: 'Controls' }).click()
  await page.getByRole('button', { name: 'More' }).click()
  await page.getByRole('option', { name: '5-3-2', exact: true }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  const centreBacks = ['Left centre back', 'Centre back', 'Right centre back'].map((position) => playerAt(page, position))

  for (const centreBack of centreBacks) await nameByClick(page, centreBack, NAME_THAT_REACHES)
  await page.getByRole('button', { name: 'Close' }).click()

  const parts = await Promise.all(centreBacks.map((centreBack) => partsOf(page, centreBack)))
  await expect(async () => {
    const shapes = await Promise.all(parts.map(({ shape }) => boxOf(shape)))
    const names = await Promise.all(parts.map(({ name }) => boxOf(name)))
    const grass = await boxOf(page.getByTestId('grass'))

    expect(names.map((name, index) => name.y < (shapes[index]?.y ?? 0))).toEqual([false, true, false])
    for (const [nameIndex, name] of names.entries()) {
      const otherShapes = shapes.filter((_, shapeIndex) => shapeIndex !== nameIndex)
      expect(otherShapes.some((shape) => doOverlap(name, shape))).toBe(false)
      expect(names.some((other, otherIndex) => otherIndex !== nameIndex && doOverlap(name, other))).toBe(false)
      expect(name.x).toBeGreaterThanOrEqual(grass.x)
      expect(name.x + name.width).toBeLessThanOrEqual(grass.x + grass.width)
    }
  }).toPass()
})

test('a name with nowhere clear stays under its player, running into another', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/fm')
  const players = ['Left centre back', 'Right centre back', 'Right back'].map((position) => playerAt(page, position))

  for (const player of players) await nameByClick(page, player, WIDEST_NAME)
  await page.getByRole('button', { name: 'Close' }).click()

  const [left, stuck] = await Promise.all(players.map((player) => partsOf(page, player)))
  if (!left || !stuck) throw new Error('Both centre backs should be on the pitch')
  await expect(async () => {
    const shape = await boxOf(stuck.shape)
    const name = await boxOf(stuck.name)

    expect(name.y).toBeGreaterThan(shape.y + shape.height / 2)
    expect(name.x + name.width / 2).toBeCloseTo(shape.x + shape.width / 2, 0)
    expect(doOverlap(name, await boxOf(left.name))).toBe(true)
  }).toPass()
})

// Below the player's centre, where the keyboard ring and the top of the name share the space
const WHERE_RING_MEETS_NAME = 63

function topmostWhereRingMeetsName(player: Locator) {
  return player.evaluate((button, unitsDown) => {
    button.scrollIntoView({ block: 'center' })
    const id = button.getAttribute('data-player')
    const copy = document.querySelector(`[data-raised-copy="${id}"]`)
    const ring = button.querySelector<SVGCircleElement>('[data-ring="focus"] circle') ?? copy?.querySelector('[data-ring="focus"] circle')
    const matrix = ring?.getScreenCTM()
    if (!matrix) return null

    const { x, y } = new DOMPoint(0, unitsDown).matrixTransform(matrix)

    return document.elementFromPoint(x, y)?.tagName
  }, WHERE_RING_MEETS_NAME)
}

test('with the keyboard on a named player there is one ring, and the name is drawn over it', async ({ page }) => {
  await page.goto('/fm')
  const winger = playerAt(page, 'Right winger')
  await winger.focus()
  await page.keyboard.press('Enter')
  await page.keyboard.type('Saka')
  await page.keyboard.press('Enter')
  await expect(winger).toBeFocused()
  const id = await winger.getAttribute('data-player')

  await expect(page.locator('[data-ring]:visible')).toHaveCount(1)
  await expect(page.locator(`[data-raised-copy="${id}"] [data-rim="selected"]`)).toHaveCSS('stroke', 'rgb(245, 200, 59)')
  expect(await topmostWhereRingMeetsName(winger)).toBe('use')

  await page.keyboard.press('Escape')

  await expect(page.getByRole('region')).toHaveCount(0)
  await expect(page.locator('[data-ring]:visible')).toHaveCount(1)
  expect(await topmostWhereRingMeetsName(winger)).toBe('use')
})
