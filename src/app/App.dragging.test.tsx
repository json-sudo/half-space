import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StrictMode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Router } from 'wouter'
import { memoryLocation } from 'wouter/memory-location'
import { findPart } from '../pitch/testHelpers'
import { layOutPitch, pointOnScreen, type ScreenPoint } from '../pitch/testLayout'
import { App } from './App'

const TARGET = { x: 30, y: 30 }
const FINGER = { pointerId: 1, isPrimary: true, button: 0, pointerType: 'mouse' }

let restoreLayout = () => {}

beforeEach(() => {
  vi.stubGlobal('innerWidth', 1440)
  restoreLayout = layOutPitch()
})

afterEach(() => {
  restoreLayout()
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

async function openWithFormation() {
  openApp('/')
  await userEvent.click(within(screen.getByRole('group', { name: 'My team' })).getByRole('button', { name: '4-3-3' }))
}

const pitch = () => screen.getByRole('group', { name: /^Pitch/ })
const striker = () => screen.getByRole('button', { name: /(^Striker, ST|, striker), my team/ })
const leftBack = () => screen.getByRole('button', { name: /(^Left back, FB|, left back), my team/ })
const spotOf = (element: HTMLElement | SVGElement) => element.style.transform

function centreOf(player: Element): ScreenPoint {
  const { x, y, width, height } = findPart(player, '[data-outline]').getBoundingClientRect()

  return { clientX: x + width / 2, clientY: y + height / 2 }
}

function drag(player: Element, to: ScreenPoint) {
  fireEvent.pointerDown(player, { ...FINGER, ...centreOf(player) })
  fireEvent.pointerMove(pitch(), { ...FINGER, ...to })
  fireEvent.pointerUp(pitch(), { ...FINGER, ...to })
  fireEvent.click(pitch(), { detail: 1, ...to })
}

const undo = () => userEvent.click(screen.getByRole('button', { name: 'Undo' }))

describe('dragging in Normal mode', () => {
  it('moves a player as one undo step', async () => {
    await openWithFormation()
    const home = spotOf(striker())

    drag(striker(), pointOnScreen(TARGET))

    expect(striker()).toHaveAccessibleName(/left half-space, defensive third$/)
    await undo()
    expect(spotOf(striker())).toBe(home)
  })

  it('saves a name being typed first, as its own undo step', async () => {
    await openWithFormation()
    const home = spotOf(leftBack())
    await userEvent.click(striker())
    await userEvent.type(screen.getByRole('textbox', { name: 'Name' }), 'Saka')

    drag(leftBack(), pointOnScreen(TARGET))

    expect(screen.getByRole('button', { name: /^Saka, striker/ })).toBeInTheDocument()
    await undo()
    expect(spotOf(leftBack())).toBe(home)
    expect(screen.getByRole('button', { name: /^Saka, striker/ })).toBeInTheDocument()
    await undo()
    expect(screen.queryByRole('button', { name: /^Saka/ })).not.toBeInTheDocument()
  })

  it('leaves the panel on the selected player', async () => {
    await openWithFormation()
    await userEvent.click(striker())

    drag(leftBack(), pointOnScreen(TARGET))

    expect(screen.getByRole('heading', { level: 2, name: 'Striker' })).toBeInTheDocument()
    expect(striker()).toHaveAttribute('aria-pressed', 'true')
  })
})

describe('dragging in FM mode', () => {
  it('moves nobody', () => {
    openApp('/fm')
    const home = spotOf(striker())

    drag(striker(), pointOnScreen(TARGET))

    expect(spotOf(striker())).toBe(home)
    expect(screen.queryByRole('region')).not.toBeInTheDocument()
  })
})
