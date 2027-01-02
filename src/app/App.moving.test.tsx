import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StrictMode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Router } from 'wouter'
import { memoryLocation } from 'wouter/memory-location'
import { listAnnouncements } from '../announcements/testHelpers'
import type { PitchCoordinates } from '../formations/startingCoordinates'
import type { useNormalModeMove } from '../normal-mode/useNormalModeMove'
import { BALL_ID } from '../pitch/Ball'
import { App } from './App'

// Nothing on screen starts a move yet, so the tests take hold of the one the pitch will use
const moveHolder = vi.hoisted(() => ({ current: null as ReturnType<typeof useNormalModeMove> | null }))

vi.mock('../normal-mode/NormalMode', async (importOriginal) => {
  const { NormalMode } = await importOriginal<typeof import('../normal-mode/NormalMode')>()
  const { useNormalModeMove: useMove } = await import('../normal-mode/useNormalModeMove')

  function MoveProbe() {
    moveHolder.current = useMove()
    return null
  }

  return {
    NormalMode: () => (
      <>
        <NormalMode />
        <MoveProbe />
      </>
    ),
  }
})

const ON_THE_RIGHT_UP_FRONT = { x: 90, y: 90 }
const A_LITTLE_FURTHER = { x: 91, y: 91 }
const IN_MY_OWN_HALF = { x: 20, y: 20 }

function openNormalMode(windowWidth = 1440) {
  vi.stubGlobal('innerWidth', windowWidth)
  const { hook, navigate } = memoryLocation({ path: '/' })
  render(
    <StrictMode>
      <Router hook={hook}>
        <App />
      </Router>
    </StrictMode>,
  )

  return { goTo: (path: string) => act(() => navigate(path)) }
}

async function openWithFormation() {
  const app = openNormalMode()
  await choose('4-3-3')

  return app
}

function choose(formation: string) {
  return userEvent.click(within(screen.getByRole('group', { name: 'My team' })).getByRole('button', { name: formation }))
}

function button(name: string | RegExp): HTMLElement {
  return screen.getByRole('button', { name })
}

function press(name: string) {
  return userEvent.click(button(name))
}

const striker = () => button(/(^Striker, ST|, striker), my team/)
const ball = () => button(/^Ball/)
const leftBack = () => button(/(^Left back, FB|, left back), my team/)
const undo = () => button('Undo')

function idOf(player: HTMLElement): string {
  return player.getAttribute('data-selects') ?? ''
}

function spotOf(element: HTMLElement): string {
  return element.style.transform
}

function move() {
  if (!moveHolder.current) {
    throw new Error('Normal mode is not open')
  }
  return moveHolder.current
}

function pickUp(id: string): void {
  act(() => move().start(id))
}

function moveTo(coordinates: PitchCoordinates): void {
  act(() => move().moveTo(coordinates))
}

function putDown(): void {
  act(() => move().finish())
}

function cancel(): void {
  act(() => move().cancel())
}

function drag(id: string, coordinates: PitchCoordinates): void {
  pickUp(id)
  moveTo(coordinates)
  putDown()
}

function listRaised(): string[] {
  return [...document.querySelectorAll('[data-raised-copy][data-raised]')].map((copy) => copy.getAttribute('data-raised-copy') ?? '')
}

function pressUndoKeys() {
  return userEvent.keyboard('{Control>}z{/Control}')
}

function listNewAnnouncements(): (string | null)[] {
  return listAnnouncements().slice(1)
}

afterEach(() => {
  vi.unstubAllGlobals()
  moveHolder.current = null
})

describe('a move', () => {
  it.each([
    { what: 'a player', find: striker },
    { what: 'the ball', find: ball },
  ])('shows $what where they are being moved to', async ({ find }) => {
    await openWithFormation()
    const before = spotOf(find())

    pickUp(find === ball ? BALL_ID : idOf(find()))
    moveTo(IN_MY_OWN_HALF)

    expect(spotOf(find())).not.toBe(before)
    expect(find()).toHaveAccessibleName(/left, defensive third$/)
  })

  it.each([
    { what: 'a player', find: striker },
    { what: 'the ball', find: ball },
  ])('is one undo step for $what, however far it went', async ({ find }) => {
    await openWithFormation()
    const before = spotOf(find())
    const id = find === ball ? BALL_ID : idOf(find())

    pickUp(id)
    moveTo(IN_MY_OWN_HALF)
    moveTo(ON_THE_RIGHT_UP_FRONT)
    putDown()
    const after = spotOf(find())
    await press('Undo')

    expect(after).not.toBe(before)
    expect(spotOf(find())).toBe(before)
    await press('Redo')
    expect(spotOf(find())).toBe(after)
  })

  it('adds no undo step when cancelled, and puts the player back', async () => {
    await openWithFormation()
    const before = spotOf(striker())
    pickUp(idOf(striker()))
    moveTo(IN_MY_OWN_HALF)

    cancel()

    expect(spotOf(striker())).toBe(before)
    await press('Undo')
    expect(screen.queryByRole('button', { name: /striker/i })).not.toBeInTheDocument()
  })

  it('adds no undo step when the player is put back where they started', async () => {
    await openWithFormation()
    pickUp(idOf(striker()))
    putDown()

    await press('Undo')

    expect(screen.queryByRole('button', { name: /striker/i })).not.toBeInTheDocument()
  })
})

describe('undo during a move', () => {
  it('is off, by button and by shortcut', async () => {
    await openWithFormation()

    pickUp(idOf(striker()))
    moveTo(IN_MY_OWN_HALF)
    await press('Undo')
    await pressUndoKeys()

    expect(undo()).toHaveAttribute('aria-disabled', 'true')
    expect(striker()).toHaveAccessibleName(/left, defensive third$/)
    expect(listNewAnnouncements()).not.toContain('Undone')
  })

  it('has redo off too', async () => {
    await openWithFormation()
    drag(idOf(striker()), IN_MY_OWN_HALF)
    await press('Undo')

    pickUp(BALL_ID)
    await press('Redo')

    expect(button('Redo')).toHaveAttribute('aria-disabled', 'true')
    expect(listNewAnnouncements()).not.toContain('Redone')
  })

  it('comes back once the move is over', async () => {
    await openWithFormation()
    pickUp(idOf(striker()))

    cancel()

    expect(undo()).not.toHaveAttribute('aria-disabled')
  })
})

async function moveStrikerAway() {
  const app = await openWithFormation()
  const home = spotOf(striker())
  const id = idOf(striker())
  drag(id, ON_THE_RIGHT_UP_FRONT)
  pickUp(id)
  moveTo(IN_MY_OWN_HALF)

  return { ...app, home, id }
}

describe('a change that cancels a move', () => {
  it('choosing a formation leaves only the formation to undo', async () => {
    const { home } = await moveStrikerAway()

    await choose('4-3-3')

    expect(spotOf(striker())).toBe(home)
    expect(listNewAnnouncements().slice(-2)).toEqual(['Move cancelled', 'My team, 4-3-3'])
    await press('Undo')
    expect(striker()).toHaveAccessibleName(/right, final third$/)
  })

  it.each([
    { change: 'Reset', said: 'Formation reset' },
    { change: 'Clear', said: 'Pitch cleared' },
  ])('$change says the move was cancelled first', async ({ change, said }) => {
    await moveStrikerAway()

    await press(change)

    expect(listNewAnnouncements().slice(-2)).toEqual(['Move cancelled', said])
    await press('Undo')
    expect(striker()).toHaveAccessibleName(/right, final third$/)
  })

  it('switching mode puts the player back', async () => {
    const { goTo, id } = await moveStrikerAway()

    goTo('/fm')
    goTo('/')

    expect(striker()).toHaveAccessibleName(/right, final third$/)
    expect(listAnnouncements()).toContain('Move cancelled')
    pickUp(id)
    expect(undo()).toHaveAttribute('aria-disabled', 'true')
  })
})

describe('what screen readers hear', () => {
  it('names the player picked up, then each new zone once, then where they were put', async () => {
    await openWithFormation()

    pickUp(idOf(striker()))
    moveTo(ON_THE_RIGHT_UP_FRONT)
    moveTo(A_LITTLE_FURTHER)
    moveTo(IN_MY_OWN_HALF)
    putDown()

    expect(listNewAnnouncements()).toEqual(['Moving striker', 'right, final third', 'left, defensive third', 'Striker moved, left, defensive third'])
  })

  it('says when a move is cancelled', async () => {
    await openWithFormation()
    pickUp(BALL_ID)

    cancel()

    expect(listNewAnnouncements()).toEqual(['Moving ball', 'Move cancelled'])
  })

  it('says nothing more for a second pick up, or to cancel when nothing is moving', async () => {
    await openWithFormation()
    cancel()
    pickUp(BALL_ID)

    pickUp(idOf(striker()))

    expect(listNewAnnouncements()).toEqual(['Moving ball'])
  })
})

describe('after a move', () => {
  it('leaves the moved player drawn on top until another is selected', async () => {
    await openWithFormation()
    const id = idOf(striker())
    drag(id, IN_MY_OWN_HALF)
    expect(listRaised()).toEqual([id])

    await userEvent.click(ball())
    expect(listRaised()).toEqual([id])

    await userEvent.click(leftBack())
    expect(listRaised()).toEqual([idOf(leftBack())])
  })

  it('forgets the moved player when another is opened from the keyboard', async () => {
    await openWithFormation()
    drag(idOf(striker()), IN_MY_OWN_HALF)

    act(() => leftBack().focus())
    await userEvent.keyboard('{Enter}')

    expect(listRaised()).toEqual([idOf(leftBack())])
  })

  it('still has that player on top after a visit to FM mode', async () => {
    const { goTo } = await openWithFormation()
    const id = idOf(striker())
    drag(id, IN_MY_OWN_HALF)

    goTo('/fm')
    goTo('/')

    expect(listRaised()).toEqual([id])
  })
})
