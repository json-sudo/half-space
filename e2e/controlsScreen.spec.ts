import { AxeBuilder } from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { showPitch } from './showPitch'
import { finishTransitions, listDurations, pauseTransitionsAsTheyStart, readPlayers, seekTransitions } from './transitions'

const PHONE = { width: 390, height: 844 }
const PHONE_SIDEWAYS = { width: 844, height: 390 }
const DURATION = 750
const HALFWAY = DURATION / 2
const PITCH_PLAYERS = '[data-player]:not([aria-hidden])'

const modes = [
  { name: 'Normal mode', path: '/' },
  { name: 'FM mode', path: '/fm' },
]

function controlsScreen(page: Page) {
  return page.getByRole('dialog', { name: 'Controls' })
}

function settingsIcon(page: Page) {
  return page.getByRole('button', { name: 'Controls' })
}

function formationButton(page: Page, name: string) {
  return page.getByRole('group', { name: 'My team', exact: true }).getByRole('button', { name, exact: true })
}

async function chooseFromList(page: Page, formationName: string) {
  await formationButton(page, 'More').click()
  await page.getByRole('option', { name: formationName, exact: true }).click()
}

async function openOnPhone(page: Page, path: string) {
  await page.setViewportSize(PHONE)
  await page.goto(path)
  await expect(page.getByRole('link', { name: 'FM mode', includeHidden: true })).toBeVisible()
}

async function openControls(page: Page, path: string) {
  await openOnPhone(page, path)
  if (path === '/fm') {
    await settingsIcon(page).click()
  }
  await expect(controlsScreen(page)).toBeVisible()
}

function overlay(page: Page) {
  return controlsScreen(page).locator('xpath=../..')
}

function isFocusInControls(page: Page) {
  return controlsScreen(page).evaluate((dialog) => dialog.contains(document.activeElement))
}

async function expectNoAccessibilityProblems(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze()

  expect(violations).toEqual([])
}

test('Normal mode opens on the controls, which cover the whole window', async ({ page }) => {
  await openOnPhone(page, '/')

  await expect(controlsScreen(page)).toBeVisible()
  await expect(controlsScreen(page).getByRole('heading', { name: 'Controls' })).toBeVisible()
  expect(await isFocusInControls(page)).toBe(true)
  await expect.poll(() => overlay(page).boundingBox()).toEqual({ x: 0, y: 0, ...PHONE })
})

for (const { name, path } of modes) {
  test(`the controls of ${name} have no accessibility problems, with the list open`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await openControls(page, path)
    await expectNoAccessibilityProblems(page)

    await formationButton(page, 'More').click()
    await expect(page.getByRole('listbox')).toBeVisible()
    await expectNoAccessibilityProblems(page)
  })

  test(`"Show pitch" and Escape close the controls of ${name} and put focus on the settings icon`, async ({ page }) => {
    await openControls(page, path)

    await showPitch(page)
    await expect(controlsScreen(page)).toHaveCount(0)
    await expect(settingsIcon(page)).toBeFocused()

    await page.keyboard.press('Enter')
    await expect(controlsScreen(page)).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(controlsScreen(page)).toHaveCount(0)
    await expect(settingsIcon(page)).toBeFocused()
  })
}

test('Escape closes the formation list before it closes the controls', async ({ page }) => {
  await openControls(page, '/')
  await formationButton(page, 'More').click()
  await expect(page.getByRole('combobox', { name: 'Search formations' })).toBeFocused()

  await page.keyboard.press('Escape')
  await expect(page.getByRole('listbox')).toHaveCount(0)
  await expect(formationButton(page, 'More')).toBeFocused()
  await expect(controlsScreen(page)).toBeVisible()

  await page.keyboard.press('Escape')
  await expect(controlsScreen(page)).toHaveCount(0)
})

test('the controls slide up over 0.25 seconds, and close at once', async ({ page }) => {
  await openControls(page, '/')

  await expect(overlay(page)).toHaveCSS('animation-name', /slide-up/)
  await expect(overlay(page)).toHaveCSS('animation-duration', '0.25s')
  await expect(overlay(page)).toHaveCSS('animation-timing-function', 'ease-out')

  await showPitch(page)
  expect(await controlsScreen(page).count()).toBe(0)
})

test('with reduced motion, the controls open with no slide', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })

  await openControls(page, '/')

  await expect(overlay(page)).toHaveCSS('animation-name', 'none')
})

test('players move to a new formation once the controls have closed', async ({ page }) => {
  await openOnPhone(page, '/fm')
  const before = await readPlayers(page)
  await pauseTransitionsAsTheyStart(page)

  await settingsIcon(page).click()
  await chooseFromList(page, '4-4-2')

  await expect(controlsScreen(page)).toHaveCount(0)
  await seekTransitions(page, HALFWAY)
  expect(await listDurations(page)).toEqual([DURATION])
  const halfway = await readPlayers(page)
  await finishTransitions(page)
  const after = await readPlayers(page)
  const moved = after.filter((player, playerIndex) => Math.hypot(player.x - before[playerIndex]!.x, player.y - before[playerIndex]!.y) > 1)
  expect(moved.length).toBeGreaterThan(0)
  for (const [playerIndex, player] of halfway.entries()) {
    expect(player.x).toBeCloseTo((before[playerIndex]!.x + after[playerIndex]!.x) / 2, 0)
    expect(player.y).toBeCloseTo((before[playerIndex]!.y + after[playerIndex]!.y) / 2, 0)
  }
})

test('after Clear the players stay behind the controls, and leave once they close', async ({ page }) => {
  await openControls(page, '/')
  await formationButton(page, '4-3-3').click()
  await finishTransitions(page)
  const before = await readPlayers(page)

  await page.getByRole('button', { name: 'Menu' }).click()
  await page.getByRole('menuitem', { name: 'Clear' }).click()

  await expect(controlsScreen(page)).toBeVisible()
  await page.waitForTimeout(DURATION)
  expect(await isFocusInControls(page)).toBe(true)
  expect(await readPlayers(page)).toEqual(before)

  await pauseTransitionsAsTheyStart(page)
  await showPitch(page)
  await seekTransitions(page, HALFWAY)
  const leaving = await readPlayers(page)
  expect(leaving).toHaveLength(before.length)
  for (const { opacity } of leaving) {
    expect(opacity).toBeCloseTo(0.5, 1)
  }
  await expect(page.locator('[data-player]')).toHaveCount(0)
})

test('widening to 1200px closes the controls, with focus on the main area', async ({ page }) => {
  await openControls(page, '/')

  await page.setViewportSize({ width: 1200, height: 844 })
  await expect(controlsScreen(page)).toHaveCount(0)
  await expect(page.getByRole('main')).toBeFocused()

  await page.setViewportSize(PHONE)
  await expect(page.getByRole('button', { name: 'Controls' })).toBeVisible()
  await expect(controlsScreen(page)).toHaveCount(0)
})

test('on a phone held sideways, "Show pitch" stays in view while the list scrolls', async ({ page }) => {
  await page.setViewportSize(PHONE_SIDEWAYS)
  await page.goto('/')
  await formationButton(page, 'More').click()

  await page.getByRole('option').last().scrollIntoViewIfNeeded()

  await expect(page.getByRole('option').last()).toBeInViewport()
  await expect(page.getByRole('button', { name: 'Show pitch' })).toBeInViewport({ ratio: 1 })
})

test.describe('on a touch screen', () => {
  test.use({ hasTouch: true })

  test('tapping a formation closes the controls and presses nothing underneath', async ({ page }) => {
    await openControls(page, '/')

    await formationButton(page, '4-3-3').tap()

    await expect(controlsScreen(page)).toHaveCount(0)
    await expect(page.locator(PITCH_PLAYERS)).toHaveCount(10)
    await page.waitForTimeout(DURATION)
    await expect(controlsScreen(page)).toHaveCount(0)
    await expect(page.getByRole('menu')).toHaveCount(0)
    await expect(page).toHaveURL('/')
  })
})
