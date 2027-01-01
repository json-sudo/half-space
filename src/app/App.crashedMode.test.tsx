import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StrictMode } from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { Router } from 'wouter'
import { memoryLocation } from 'wouter/memory-location'
import { useFmModePlan } from '../fm-mode/useFmModePlan'
import { useNormalModePlan } from '../normal-mode/useNormalModePlan'
import { App } from './App'

const drawing = vi.hoisted(() => ({ isBroken: false }))

vi.mock('../normal-mode/NormalMode', () => ({ NormalMode: () => <FakeNormalMode /> }))
vi.mock('../fm-mode/FmMode', () => ({ FmMode: () => <FakeFmMode /> }))

function FakeNormalMode() {
  const { failedChange, makeChange } = useNormalModePlan()
  if (failedChange) {
    throw failedChange.error
  }
  if (drawing.isBroken) {
    throw new Error('Normal mode cannot be drawn')
  }

  return (
    <>
      <button type="button" onClick={() => makeChange({ type: 'chooseFormation', teamId: 'myTeam', formationId: '4-4-2' })}>
        Choose 4-4-2
      </button>
      <button type="button" onClick={() => makeChange({ type: 'moveBall', coordinates: { x: 101, y: 50 } })}>
        Move the ball off the pitch
      </button>
    </>
  )
}

function FakeFmMode() {
  const { makeChange } = useFmModePlan()

  return (
    <button type="button" onClick={() => makeChange({ type: 'namePlayer', playerId: 'my-team-goalkeeper', typedName: 'Raya' })}>
      Name the goalkeeper
    </button>
  )
}

function openAt(path: string, windowWidth = 1440) {
  vi.stubGlobal('innerWidth', windowWidth)
  const { hook, navigate } = memoryLocation({ path })
  render(
    <StrictMode>
      <Router hook={hook}>
        <App />
      </Router>
    </StrictMode>,
  )

  return { goTo: (nextPath: string) => act(() => navigate(nextPath)) }
}

function press(buttonName: string) {
  return userEvent.click(screen.getByRole('button', { name: buttonName }))
}

function settingsIcon(): HTMLElement {
  return screen.getByRole('button', { name: 'Controls' })
}

function undoButton(): HTMLElement {
  return screen.getByRole('button', { name: 'Undo' })
}

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  drawing.isBroken = false
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

it('disables the header buttons from a crashing change until "Try again"', async () => {
  openAt('/')
  await press('Choose 4-4-2')
  expect(undoButton()).not.toHaveAttribute('aria-disabled')

  await press('Move the ball off the pitch')
  expect(undoButton()).toHaveAttribute('aria-disabled', 'true')

  await press('Try again')
  expect(undoButton()).not.toHaveAttribute('aria-disabled')
})

it('disables the header buttons of a mode that cannot be drawn', async () => {
  const { goTo } = openAt('/')
  await press('Choose 4-4-2')
  drawing.isBroken = true

  goTo('/fm')
  goTo('/')

  expect(screen.getByRole('alert')).toBeInTheDocument()
  expect(undoButton()).toHaveAttribute('aria-disabled', 'true')
})

it('disables the settings icon while a mode shows its crash message', async () => {
  openAt('/', 390)
  await press('Choose 4-4-2')
  expect(settingsIcon()).not.toHaveAttribute('aria-disabled')

  await press('Move the ball off the pitch')
  expect(settingsIcon()).toHaveAttribute('aria-disabled', 'true')

  await press('Try again')
  expect(settingsIcon()).not.toHaveAttribute('aria-disabled')
})

it('leaves the other mode its header buttons', async () => {
  const { goTo } = openAt('/')
  await press('Choose 4-4-2')
  await press('Move the ball off the pitch')

  goTo('/fm')
  await press('Name the goalkeeper')
  expect(screen.getByRole('button', { name: 'Reset' })).not.toHaveAttribute('aria-disabled')

  goTo('/')
  expect(undoButton()).toHaveAttribute('aria-disabled', 'true')
})
