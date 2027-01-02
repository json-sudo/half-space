import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { act, StrictMode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Router } from 'wouter'
import { memoryLocation } from 'wouter/memory-location'
import { listAnnouncements } from '../announcements/testHelpers'
import { layOutPitch, pointOnScreen } from '../pitch/testLayout'
import { PITCH_LENGTH } from '../plan/pitchMeasurements'
import { App } from './App'

beforeEach(() => {
  vi.stubGlobal('innerWidth', 1440)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

const FINGER = { pointerId: 1, isPrimary: true, button: 0, pointerType: 'mouse' }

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

async function openWithFormation() {
  openApp('/')
  await userEvent.click(within(screen.getByRole('group', { name: 'My team' })).getByRole('button', { name: '4-3-3' }))
}

const striker = () => screen.getByRole('button', { name: /(^Striker, ST|, striker), my team/ })
const ball = () => screen.getByRole('button', { name: /^Ball/ })
const leftBack = () => screen.getByRole('button', { name: /(^Left back, FB|, left back), my team/ })
const pitch = () => screen.getByRole('group', { name: /^Pitch/ })
const undoButton = () => screen.getByRole('button', { name: 'Undo' })
const press = (keys: string) => userEvent.keyboard(keys)
const focus = (element: HTMLElement) => act(() => element.focus())
const listNewAnnouncements = () => listAnnouncements().slice(1)

function metresOf(element: HTMLElement): { across: number; along: number } {
  const [across = Number.NaN, down = 0] = element.style.transform.match(/-?[\d.]+(?=px)/g)?.map(Number) ?? []

  return { across, along: PITCH_LENGTH - down }
}

function movedFrom(before: { across: number; along: number }, element: HTMLElement) {
  const after = metresOf(element)

  return { across: Number((after.across - before.across).toFixed(6)), along: Number((after.along - before.along).toFixed(6)) }
}

describe('a player picked up with Space', () => {
  it.each([
    { keys: '{ArrowUp}', across: 0, along: 2 },
    { keys: '{ArrowDown}', across: 0, along: -2 },
    { keys: '{ArrowLeft}', across: -2, along: 0 },
    { keys: '{ArrowRight}', across: 2, along: 0 },
    { keys: '{Shift>}{ArrowDown}{/Shift}', across: 0, along: -10 },
    { keys: '{Shift>}{ArrowLeft}{/Shift}', across: -10, along: 0 },
  ])('moves that way on screen with $keys', async ({ keys, across, along }) => {
    await openWithFormation()
    focus(striker())
    const before = metresOf(striker())

    await press(` ${keys}`)

    expect(movedFrom(before, striker())).toEqual({ across, along })
    expect(striker()).toHaveFocus()
  })

  it('is dropped with Space, as one undo step', async () => {
    await openWithFormation()
    focus(striker())
    const home = metresOf(striker())

    await press(' {ArrowDown}{ArrowDown}{ArrowLeft} ')

    expect(movedFrom(home, striker())).toEqual({ across: -2, along: -4 })
    expect(undoButton()).not.toHaveAttribute('aria-disabled')
    await userEvent.click(undoButton())
    expect(metresOf(striker())).toEqual(home)
  })

  it('no longer moves once dropped, and the arrows visit the next player again', async () => {
    await openWithFormation()
    focus(striker())
    await press(' {ArrowDown} ')
    const dropped = metresOf(striker())

    await press('{ArrowLeft}')

    expect(metresOf(striker())).toEqual(dropped)
    expect(striker()).not.toHaveFocus()
  })

  it('can be the ball', async () => {
    await openWithFormation()
    focus(ball())
    const before = metresOf(ball())

    await press(' {ArrowRight} ')

    expect(movedFrom(before, ball())).toEqual({ across: 2, along: 0 })
  })

  it('stops at the lines', async () => {
    await openWithFormation()
    focus(striker())

    await press(` {Shift>}${'{ArrowUp}'.repeat(11)}{/Shift} `)

    expect(metresOf(striker()).along).toBe(PITCH_LENGTH)
  })

  it('is not dropped again by a Space that is held down', async () => {
    await openWithFormation()
    focus(striker())
    await press(' ')

    fireEvent.keyDown(striker(), { key: ' ', repeat: true })

    expect(undoButton()).toHaveAttribute('aria-disabled', 'true')
  })

  it('is read as picked up, then by each new zone, then where they were put', async () => {
    await openWithFormation()
    focus(striker())

    await press(` {Shift>}${'{ArrowLeft}'.repeat(2)}{/Shift} `)

    expect(listNewAnnouncements()).toEqual(['Moving striker', 'left half-space, final third', 'Striker moved, left half-space, final third'])
  })
})

describe('putting a picked-up player back', () => {
  it('happens on Escape, which leaves the panel open until pressed again', async () => {
    await openWithFormation()
    await userEvent.click(striker())
    const home = metresOf(striker())

    await press(' {ArrowDown}{Escape}')

    expect(metresOf(striker())).toEqual(home)
    expect(screen.getByRole('region', { name: 'Striker' })).toBeInTheDocument()
    expect(listNewAnnouncements().at(-1)).toBe('Move cancelled')
    await press('{Escape}')
    expect(screen.queryByRole('region')).not.toBeInTheDocument()
  })

  it('happens when focus leaves the pitch', async () => {
    await openWithFormation()
    focus(striker())
    const home = metresOf(striker())
    await press(' {ArrowDown}')

    await userEvent.tab()

    expect(metresOf(striker())).toEqual(home)
    expect(listNewAnnouncements().at(-1)).toBe('Move cancelled')
  })

  it('does not happen when only the window loses focus', async () => {
    await openWithFormation()
    focus(striker())
    const home = metresOf(striker())
    await press(' {ArrowDown}')

    fireEvent.focusOut(striker())

    expect(movedFrom(home, striker())).toEqual({ across: 0, along: -2 })
  })
})

describe('Space in FM mode', () => {
  it('picks nobody up, so the arrows visit the next player', async () => {
    openApp('/fm')
    focus(striker())
    const home = metresOf(striker())

    await press(' {ArrowLeft}')

    expect(metresOf(striker())).toEqual(home)
    expect(striker()).not.toHaveFocus()
  })
})

describe('Enter after picking up with Space', () => {
  it('drops them, and leaves focus on them', async () => {
    await openWithFormation()
    focus(striker())
    const home = metresOf(striker())

    await press(' {ArrowDown}{Enter}')

    expect(movedFrom(home, striker())).toEqual({ across: 0, along: -2 })
    expect(striker()).toHaveFocus()
    expect(screen.queryByRole('region')).not.toBeInTheDocument()
    expect(undoButton()).not.toHaveAttribute('aria-disabled')
  })
})

describe('while a player is picked up', () => {
  it.each(['{Home}', '{End}'])('does nothing on %s', async (key) => {
    await openWithFormation()
    focus(striker())

    await press(` ${key}`)

    expect(striker()).toHaveFocus()
  })

  it('does not change who is selected', async () => {
    await openWithFormation()
    await userEvent.click(leftBack())
    focus(striker())

    await press(' {ArrowDown} ')

    expect(screen.getByRole('region', { name: 'Left back' })).toBeInTheDocument()
    expect(striker()).toHaveAttribute('aria-pressed', 'false')
  })
})

let restoreLayout = () => {}

async function holdStriker() {
  await openWithFormation()
  focus(striker())
  const home = metresOf(striker())
  await press(' {ArrowDown}')

  return home
}

describe('a click or tap on the pitch after picking up with Space', () => {
  beforeEach(() => {
    restoreLayout = layOutPitch()
  })

  afterEach(() => {
    restoreLayout()
  })

  it('puts them back, then selects the player clicked', async () => {
    const home = await holdStriker()

    await userEvent.click(leftBack())

    expect(metresOf(striker())).toEqual(home)
    expect(screen.getByRole('region', { name: 'Left back' })).toBeInTheDocument()
    expect(listNewAnnouncements().at(-1)).toBe('Move cancelled')
  })

  it('puts them back for a player activated by a screen reader', async () => {
    const home = await holdStriker()

    fireEvent.click(leftBack())

    expect(metresOf(striker())).toEqual(home)
    expect(screen.getByRole('region', { name: 'Left back' })).toBeInTheDocument()
  })

  it('puts them back, then drags as usual', async () => {
    const home = await holdStriker()
    const leftBackHome = metresOf(leftBack())
    const from = pointOnScreen({ x: 14, y: 25 })
    const to = pointOnScreen({ x: 40, y: 40 })

    fireEvent.pointerDown(leftBack(), { ...FINGER, ...from })
    fireEvent.pointerMove(pitch(), { ...FINGER, ...to })
    fireEvent.pointerUp(pitch(), { ...FINGER, ...to })

    expect(metresOf(striker())).toEqual(home)
    expect(metresOf(leftBack())).not.toEqual(leftBackHome)
  })
})

describe('Enter held down', () => {
  it('drops a picked-up player without opening their panel', async () => {
    openApp('/')
    await userEvent.click(within(screen.getByRole('group', { name: 'My team' })).getByRole('button', { name: '4-3-3' }))
    const forward = screen.getByRole('button', { name: /(^Striker, ST|, striker), my team/ })
    act(() => forward.focus())
    await userEvent.keyboard(' ')

    fireEvent.keyDown(forward, { key: 'Enter' })
    fireEvent.keyDown(forward, { key: 'Enter', repeat: true })

    expect(screen.queryByRole('region')).not.toBeInTheDocument()
  })
})
