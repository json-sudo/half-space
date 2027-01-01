import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { type ComponentProps, StrictMode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Router, useRoute } from 'wouter'
import { memoryLocation } from 'wouter/memory-location'
import { useFmModePlan } from '../fm-mode/useFmModePlan'
import { useNormalModePlan } from '../normal-mode/useNormalModePlan'
import type { Pitch } from '../pitch/Pitch'
import type { TeamId } from '../plan/teamId'
import { App } from './App'
import { normalModePage } from './pages'

const drawing = vi.hoisted(() => ({ isBroken: false }))

vi.mock('./header/Header', () => ({ Header: () => <PlanControls /> }))

vi.mock('../pitch/Pitch', async (importOriginal) => {
  const original = await importOriginal<{ Pitch: typeof Pitch }>()

  return {
    Pitch: (props: ComponentProps<typeof Pitch>) => {
      if (drawing.isBroken) {
        throw new Error('The pitch cannot be drawn')
      }
      return <original.Pitch {...props} />
    },
  }
})

function NormalModeControls() {
  const { history, makeChange } = useNormalModePlan()
  const choose = (teamId: TeamId) => makeChange({ type: 'chooseFormation', teamId, formationId: '4-4-2' })

  return (
    <>
      <p>Undo steps: {history.undoSteps.length}</p>
      <button type="button" onClick={() => choose('myTeam')}>
        Choose 4-4-2
      </button>
      <button type="button" onClick={() => choose('opponent')}>
        Choose 4-4-2 for the opponent
      </button>
      <button type="button" onClick={() => makeChange({ type: 'undo' })}>
        Undo
      </button>
      <button type="button" onClick={() => makeChange({ type: 'moveBall', coordinates: { x: 101, y: 50 } })}>
        Move the ball off the pitch
      </button>
    </>
  )
}

function PlanControls() {
  const [isNormalModeOpen] = useRoute(normalModePage.pattern)
  const { makeChange } = useFmModePlan()

  return (
    <>
      {isNormalModeOpen && <NormalModeControls />}
      <button type="button" onClick={() => makeChange({ type: 'namePlayer', playerId: 'my-team-goalkeeper', typedName: 'Raya' })}>
        Name the goalkeeper
      </button>
      <button type="button" onClick={() => makeChange({ type: 'setOpponent', isOpponentOn: true })}>
        Add the opponent
      </button>
      <button type="button" onClick={() => makeChange({ type: 'namePlayer', playerId: 'nobody', typedName: 'Saka' })}>
        Name a player who does not exist
      </button>
    </>
  )
}

function openAt(path: string, { windowWidth = 1440 } = {}) {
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

function countPlayersOnPitch(idStart: 'my-team' | 'opponent'): number {
  return document.querySelectorAll(`[data-player^="${idStart}-"]:not([aria-hidden])`).length
}

function findGoalkeeperName(): string | undefined {
  return document.querySelector('[data-player="my-team-goalkeeper"] title')?.textContent ?? undefined
}

afterEach(() => {
  drawing.isBroken = false
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('plans held above the modes', () => {
  it('keeps the Normal mode plan and its undo steps through FM mode and the error page', async () => {
    const { goTo } = openAt('/')
    await press('Choose 4-4-2')

    goTo('/fm')
    goTo('/nothing-here')
    goTo('/')

    expect(countPlayersOnPitch('my-team')).toBe(10)
    expect(screen.getByText('Undo steps: 1')).toBeInTheDocument()
    await press('Undo')
    expect(countPlayersOnPitch('my-team')).toBe(0)
  })

  it('keeps the FM mode plan through Normal mode and the error page', async () => {
    const { goTo } = openAt('/fm')
    await press('Name the goalkeeper')

    goTo('/')
    goTo('/nothing-here')
    goTo('/fm')

    expect(findGoalkeeperName()).toBe('Raya')
  })
})

describe('a new Normal mode plan', () => {
  it.each([
    { windowWidth: 390, opponents: 10 },
    { windowWidth: 1199, opponents: 10 },
    { windowWidth: 1200, opponents: 0 },
    { windowWidth: 1440, opponents: 0 },
  ])('has the opponent on only on mobile: $opponents opponents at $windowWidth px', async ({ windowWidth, opponents }) => {
    openAt('/', { windowWidth })
    if (windowWidth < 1200) await press('Show pitch')

    await press('Choose 4-4-2 for the opponent')

    expect(countPlayersOnPitch('opponent')).toBe(opponents)
  })

  it('goes by the width when Normal mode first opens, not when the site loads', async () => {
    const { goTo } = openAt('/fm', { windowWidth: 1440 })
    vi.stubGlobal('innerWidth', 390)

    goTo('/')
    await press('Show pitch')
    await press('Choose 4-4-2 for the opponent')

    expect(countPlayersOnPitch('opponent')).toBe(10)
  })

  it('stays as it was made when the width changes afterwards', async () => {
    const { goTo } = openAt('/', { windowWidth: 1440 })
    vi.stubGlobal('innerWidth', 390)

    goTo('/fm')
    goTo('/')
    await press('Show pitch')
    await press('Choose 4-4-2 for the opponent')

    expect(countPlayersOnPitch('opponent')).toBe(0)
  })
})

describe('when a change to a plan crashes', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('shows the message in that mode, with the header still there and nothing to lose', async () => {
    openAt('/')

    await press('Move the ball off the pitch')

    expect(screen.getByRole('main')).toContainElement(screen.getByRole('alert'))
    expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong.')
    expect(screen.getByRole('alert')).not.toHaveTextContent('afresh')
    expect(screen.getByRole('button', { name: 'Name the goalkeeper' })).toBeInTheDocument()
  })

  it('brings Normal mode back as it was before the change', async () => {
    openAt('/')
    await press('Choose 4-4-2')
    await press('Move the ball off the pitch')

    await press('Try again')

    expect(countPlayersOnPitch('my-team')).toBe(10)
    expect(screen.getByText('Undo steps: 1')).toBeInTheDocument()
    expect(screen.getByRole('main')).toHaveFocus()
  })

  it('brings FM mode back as it was before the change', async () => {
    openAt('/fm')
    await press('Name the goalkeeper')
    await press('Name a player who does not exist')
    expect(screen.getByRole('alert')).toBeInTheDocument()

    await press('Try again')

    expect(findGoalkeeperName()).toBe('Raya')
  })

  it('leaves the other mode as it was', async () => {
    const { goTo } = openAt('/fm')
    await press('Name the goalkeeper')
    goTo('/')
    await press('Move the ball off the pitch')

    goTo('/fm')

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(findGoalkeeperName()).toBe('Raya')
  })

  it('keeps changes made while the message shows', async () => {
    openAt('/')
    await press('Move the ball off the pitch')
    await press('Choose 4-4-2')

    await press('Try again')

    expect(countPlayersOnPitch('my-team')).toBe(10)
  })
})

describe('when a mode cannot be drawn', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('starts only Normal mode afresh on "Try again", after saying so', async () => {
    const { goTo } = openAt('/')
    await press('Choose 4-4-2')
    await press('Name the goalkeeper')
    drawing.isBroken = true
    await press('Choose 4-4-2 for the opponent')
    expect(screen.getByRole('alert')).toHaveTextContent('Trying again starts Normal mode afresh.')

    drawing.isBroken = false
    await press('Try again')

    expect(countPlayersOnPitch('my-team')).toBe(0)
    expect(screen.getByText('Undo steps: 0')).toBeInTheDocument()
    expect(screen.getByRole('main')).toHaveFocus()
    goTo('/fm')
    expect(findGoalkeeperName()).toBe('Raya')
  })

  it('starts only FM mode afresh on "Try again", after saying so', async () => {
    const { goTo } = openAt('/')
    await press('Choose 4-4-2')
    goTo('/fm')
    await press('Name the goalkeeper')
    drawing.isBroken = true
    await press('Add the opponent')
    expect(screen.getByRole('alert')).toHaveTextContent('Trying again starts FM mode afresh.')

    drawing.isBroken = false
    await press('Try again')

    expect(findGoalkeeperName()).toBeUndefined()
    goTo('/')
    expect(countPlayersOnPitch('my-team')).toBe(10)
    expect(screen.getByText('Undo steps: 1')).toBeInTheDocument()
  })
})

it('starts both plans afresh after a crash outside the modes, and says so', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  const { goTo } = openAt('/fm')
  await press('Name the goalkeeper')
  const widthCheck = vi.spyOn(window, 'matchMedia').mockImplementation(() => {
    throw new Error('The width cannot be read')
  })

  goTo('/')

  expect(screen.getByRole('main')).toContainElement(screen.getByRole('alert'))
  expect(screen.getByRole('alert')).toHaveTextContent('Trying again starts Normal mode and FM mode afresh.')
  expect(screen.queryByRole('button', { name: 'Name the goalkeeper' })).not.toBeInTheDocument()

  widthCheck.mockRestore()
  await press('Try again')

  expect(screen.getByRole('main')).toHaveFocus()
  goTo('/fm')
  expect(findGoalkeeperName()).toBeUndefined()
})
