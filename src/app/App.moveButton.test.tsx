import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { act, StrictMode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Router } from 'wouter'
import { memoryLocation } from 'wouter/memory-location'
import { listAnnouncements } from '../announcements/testHelpers'
import type { PitchCoordinates } from '../formations/startingCoordinates'
import { layOutPitch, pointOnScreen, type ScreenPoint } from '../pitch/testLayout'
import { findPart } from '../pitch/testHelpers'
import { PITCH_LENGTH } from '../plan/pitchMeasurements'
import { App } from './App'

const FINGER = { pointerId: 1, isPrimary: true, button: 0, pointerType: 'mouse' }
const SPOT = { x: 30, y: 30 }
const FURTHER_SPOT = { x: 70, y: 60 }

beforeEach(() => {
  vi.stubGlobal('innerWidth', 1440)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

function openApp(path: string) {
  const { hook } = memoryLocation({ path })
  render(
    <StrictMode>
      <Router hook={hook}>
        <App />
      </Router>
    </StrictMode>,
  )
}

function formation(name: string) {
  return userEvent.click(within(screen.getByRole('group', { name: 'My team' })).getByRole('button', { name }))
}

async function openWithFormation() {
  openApp('/')
  await formation('4-3-3')
}

const button = (name: string | RegExp) => screen.getByRole('button', { name })
const striker = () => button(/(^Striker, ST|, striker), my team/)
const leftBack = () => button(/(^Left back, FB|, left back), my team/)
const ball = () => button(/^Ball/)
const moveButton = () => button('Move')
const upArrow = () => button('Move up')
const panel = () => screen.getByRole('region')
const pitch = () => screen.getByRole('group', { name: /^Pitch/ })
const nameField = () => screen.queryByRole('textbox', { name: 'Name' })
const press = (keys: string) => userEvent.keyboard(keys)
const focus = (element: HTMLElement) => act(() => element.focus())
const click = (element: HTMLElement) => userEvent.click(element)
const listNewAnnouncements = () => listAnnouncements().slice(1)

function metresOf(element: HTMLElement): { across: number; along: number } {
  const [across = Number.NaN, down = 0] = element.style.transform.match(/-?[\d.]+(?=px)/g)?.map(Number) ?? []

  return { across, along: PITCH_LENGTH - down }
}

function movedFrom(before: { across: number; along: number }, element: HTMLElement) {
  const after = metresOf(element)

  return { across: Number((after.across - before.across).toFixed(6)), along: Number((after.along - before.along).toFixed(6)) }
}

async function startMoving(find: () => HTMLElement = striker) {
  await openWithFormation()
  await click(find())
  const home = metresOf(find())
  await click(moveButton())

  return home
}

function expectUndoToBe(state: 'on' | 'off') {
  expect(button('Undo').getAttribute('aria-disabled')).toBe(state === 'off' ? 'true' : null)
}

async function expectOnlyTheFormationToUndo() {
  await click(button('Undo'))
  expect(screen.queryByRole('button', { name: /striker/i })).not.toBeInTheDocument()
}

describe('the Move button', () => {
  it('is under the name field', async () => {
    await openWithFormation()

    await click(striker())

    expect(nameField()?.compareDocumentPosition(moveButton())).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
  })

  it('takes the place of the name field for the ball, and Enter on the ball puts focus on it', async () => {
    await openWithFormation()
    focus(ball())

    await press('{Enter}')

    expect(nameField()).not.toBeInTheDocument()
    expect(moveButton()).toHaveFocus()
  })

  it('is not in FM mode', async () => {
    openApp('/fm')

    await click(striker())

    expect(screen.queryByRole('button', { name: 'Move' })).not.toBeInTheDocument()
  })

  it('swaps the name field for the arrows, Done and Cancel, and puts focus on the up arrow', async () => {
    await startMoving()

    expect(panel()).toHaveTextContent('Choose a spot on the pitch, or use the arrows.')
    for (const name of ['Move up', 'Move left', 'Move down', 'Move right', 'Done', 'Cancel', 'Close']) {
      expect(within(panel()).getByRole('button', { name })).toBeInTheDocument()
    }
    expect(nameField()).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Move' })).not.toBeInTheDocument()
    expect(upArrow()).toHaveFocus()
    expect(listNewAnnouncements()).toContain('Moving striker')
    expectUndoToBe('off')
  })

  it('saves a name being typed first', async () => {
    await openWithFormation()
    await click(striker())
    await userEvent.type(screen.getByRole('textbox', { name: 'Name' }), 'Saka')

    await click(moveButton())
    await click(button('Done'))

    expect(button(/^Saka, striker/)).toBeInTheDocument()
    await click(button('Undo'))
    expect(screen.queryByRole('button', { name: /^Saka/ })).not.toBeInTheDocument()
  })

  it('puts a player picked up with Space back, then starts afresh', async () => {
    await openWithFormation()
    await click(leftBack())
    focus(striker())
    const home = metresOf(striker())
    await press(' {ArrowDown}')

    await click(moveButton())

    expect(metresOf(striker())).toEqual(home)
    expect(listNewAnnouncements().slice(-2)).toEqual(['Move cancelled', 'Moving left back'])
    expect(upArrow()).toHaveFocus()
  })
})

describe('moving with the Move button', () => {
  it.each([
    { name: 'Move up', across: 0, along: 2 },
    { name: 'Move down', across: 0, along: -2 },
    { name: 'Move left', across: -2, along: 0 },
    { name: 'Move right', across: 2, along: 0 },
  ])('goes 2 metres with $name', async ({ name, across, along }) => {
    const home = await startMoving()

    await click(button(name))

    expect(movedFrom(home, striker())).toEqual({ across, along })
  })

  it('also takes the arrow keys, from the panel', async () => {
    const home = await startMoving()

    await press('{ArrowLeft}{Shift>}{ArrowDown}{/Shift}')

    expect(movedFrom(home, striker())).toEqual({ across: -2, along: -10 })
  })

  it('takes the arrow keys when focus is on nothing, as it is after a tap', async () => {
    const home = await startMoving()
    act(() => upArrow().blur())

    await press('{ArrowLeft}')

    expect(movedFrom(home, striker())).toEqual({ across: -2, along: 0 })
  })

  it('takes the arrow keys on the pitch, without visiting other players', async () => {
    const home = await startMoving()
    focus(striker())

    await press('{ArrowLeft}{Home}{End}')

    expect(movedFrom(home, striker())).toEqual({ across: -2, along: 0 })
    expect(striker()).toHaveFocus()
  })

  it('leaves the arrow keys alone elsewhere on the page', async () => {
    const home = await startMoving()
    focus(button('4-3-3'))

    await press('{ArrowLeft}')

    expect(metresOf(striker())).toEqual(home)
  })

  it('is finished by Done as one undo step, and focus goes back to Move', async () => {
    const home = await startMoving()
    await press('{ArrowDown}{ArrowDown}')

    await click(button('Done'))

    expect(movedFrom(home, striker())).toEqual({ across: 0, along: -4 })
    expect(moveButton()).toHaveFocus()
    expect(nameField()).toBeInTheDocument()
    await click(button('Undo'))
    expect(metresOf(striker())).toEqual(home)
  })

  it.each([
    { way: 'Cancel', leave: () => click(button('Cancel')) },
    { way: 'Escape', leave: () => press('{Escape}') },
  ])('is cancelled by $way, and focus goes back to Move', async ({ leave }) => {
    const home = await startMoving()
    await press('{ArrowDown}')

    await leave()

    expect(metresOf(striker())).toEqual(home)
    expect(moveButton()).toHaveFocus()
    expect(panel()).toBeInTheDocument()
    expect(listNewAnnouncements().at(-1)).toBe('Move cancelled')
    await expectOnlyTheFormationToUndo()
  })

  it('closes the panel on a second Escape', async () => {
    await startMoving()

    await press('{Escape}{Escape}')

    expect(screen.queryByRole('region')).not.toBeInTheDocument()
    expect(striker()).toHaveFocus()
  })

  it('is cancelled when the panel is closed', async () => {
    const home = await startMoving()
    await press('{ArrowDown}')

    await click(button('Close'))

    expect(metresOf(striker())).toEqual(home)
    expect(screen.queryByRole('region')).not.toBeInTheDocument()
    expect(striker()).toHaveFocus()
  })

  it('is cancelled when another player is opened by keyboard', async () => {
    const home = await startMoving()
    await press('{ArrowDown}')
    focus(leftBack())

    await press('{Enter}')

    expect(metresOf(striker())).toEqual(home)
    expect(screen.getByRole('region', { name: 'Left back' })).toBeInTheDocument()
    expect(nameField()).toHaveFocus()
    expect(listNewAnnouncements().at(-1)).toBe('Move cancelled')
  })

  it('is finished by Space on that player', async () => {
    const home = await startMoving()
    await press('{ArrowDown}')
    focus(striker())

    await press(' ')

    expect(movedFrom(home, striker())).toEqual({ across: 0, along: -2 })
    expect(striker()).toHaveFocus()
    expectUndoToBe('on')
  })

  it('is finished by Enter on that player', async () => {
    const home = await startMoving()
    await press('{ArrowDown}')
    focus(striker())

    await press('{Enter}')

    expect(movedFrom(home, striker())).toEqual({ across: 0, along: -2 })
    expect(striker()).toHaveFocus()
    expect(moveButton()).toBeInTheDocument()
    expectUndoToBe('on')
  })

  it('takes no notice of Space on another player', async () => {
    await startMoving()
    focus(leftBack())

    await press(' ')

    expect(screen.getByRole('button', { name: 'Done' })).toBeInTheDocument()
    expect(listNewAnnouncements().filter((message) => message?.startsWith('Moving'))).toEqual(['Moving striker'])
  })

  it('is cancelled by choosing a formation', async () => {
    const home = await startMoving()
    await press('{ArrowDown}')

    await formation('4-3-3')

    expect(metresOf(striker())).toEqual(home)
    expect(moveButton()).toBeInTheDocument()
  })
})

let restoreLayout = () => {}

const grass = () => findPart(pitch(), '[data-pitch-surface]')

function tap(element: Element, at: ScreenPoint) {
  fireEvent.pointerDown(element, { ...FINGER, ...at })
  fireEvent.pointerUp(pitch(), { ...FINGER, ...at })
  fireEvent.click(element, { detail: 1, ...at })
}

function drag(element: Element, from: ScreenPoint, to: ScreenPoint) {
  fireEvent.pointerDown(element, { ...FINGER, ...from })
  fireEvent.pointerMove(pitch(), { ...FINGER, ...to })
  fireEvent.pointerUp(pitch(), { ...FINGER, ...to })
  fireEvent.click(pitch(), { detail: 1, ...to })
}

function centreOf(player: Element): ScreenPoint {
  const { x, y, width, height } = findPart(player, '[data-outline]').getBoundingClientRect()

  return { clientX: x + width / 2, clientY: y + height / 2 }
}

function expectStrikerAt({ x, y }: PitchCoordinates) {
  expect(metresOf(striker()).across).toBeCloseTo((x * 68) / 100)
  expect(metresOf(striker()).along).toBeCloseTo((y * 105) / 100)
}

describe('a tap on the pitch while moving with the Move button', () => {
  beforeEach(() => {
    restoreLayout = layOutPitch()
  })

  afterEach(() => {
    restoreLayout()
  })

  it('moves them there, and again, until Done', async () => {
    const home = await startMoving()

    tap(grass(), pointOnScreen(SPOT))
    expectStrikerAt(SPOT)
    tap(grass(), pointOnScreen(FURTHER_SPOT))

    expectStrikerAt(FURTHER_SPOT)
    expect(button('Done')).toBeInTheDocument()
    await click(button('Done'))
    await click(button('Undo'))
    expect(metresOf(striker())).toEqual(home)
  })

  it('moves them onto another player, who is not selected', async () => {
    await startMoving()

    tap(leftBack(), centreOf(leftBack()))

    expect(metresOf(striker())).toEqual(metresOf(leftBack()))
    expect(screen.getByRole('region', { name: 'Striker' })).toBeInTheDocument()
  })

  it('does nothing beside the grass', async () => {
    const home = await startMoving()

    tap(pitch(), { clientX: 2, clientY: 2 })

    expect(metresOf(striker())).toEqual(home)
    expect(screen.getByRole('region', { name: 'Striker' })).toBeInTheDocument()
  })

  it('moves them to a player activated by a screen reader', async () => {
    await startMoving()

    fireEvent.click(leftBack())

    expect(metresOf(striker())).toEqual(metresOf(leftBack()))
    expect(screen.getByRole('region', { name: 'Striker' })).toBeInTheDocument()
  })

  it('lets that player be dragged, as part of the same move', async () => {
    const home = await startMoving()

    drag(striker(), centreOf(striker()), pointOnScreen(SPOT))

    expectStrikerAt(SPOT)
    expect(button('Done')).toBeInTheDocument()
    await click(button('Cancel'))
    expect(metresOf(striker())).toEqual(home)
  })

  it.each(['pointerCancel', 'lostPointerCapture'] as const)(
    'puts them back where a drag began after %s, and keeps the panel open',
    async (interruption) => {
      const home = await startMoving()
      await press('{ArrowDown}')
      const whereTheDragBegan = metresOf(striker())

      fireEvent.pointerDown(striker(), { ...FINGER, ...centreOf(striker()) })
      fireEvent.pointerMove(pitch(), { ...FINGER, ...pointOnScreen(SPOT) })
      fireEvent[interruption](pitch(), FINGER)

      expect(metresOf(striker())).toEqual(whereTheDragBegan)
      expect(button('Done')).toBeInTheDocument()
      await click(button('Cancel'))
      expect(metresOf(striker())).toEqual(home)
    },
  )

  it('does not drag anyone else', async () => {
    const home = await startMoving()
    const leftBackHome = metresOf(leftBack())

    drag(leftBack(), centreOf(leftBack()), pointOnScreen(SPOT))

    expect(metresOf(leftBack())).toEqual(leftBackHome)
    expect(metresOf(striker())).toEqual(home)
  })
})
