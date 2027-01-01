import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { type ComponentProps, StrictMode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Router } from 'wouter'
import { memoryLocation } from 'wouter/memory-location'
import type * as PitchModule from '../pitch/Pitch'
import { resizeWindowTo } from '../testResizeWindow'
import { App } from './App'

const drawing = vi.hoisted(() => ({ isBroken: false }))

vi.mock('../pitch/Pitch', async (importOriginal) => {
  const { Pitch } = await importOriginal<typeof PitchModule>()

  return {
    Pitch: (props: ComponentProps<typeof Pitch>) => {
      if (drawing.isBroken) {
        throw new Error('The pitch cannot be drawn')
      }

      return <Pitch {...props} />
    },
  }
})

function openAt(path: string, windowWidth = 390) {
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

function controlsScreen(): HTMLElement | null {
  return screen.queryByRole('dialog', { name: 'Controls' })
}

function expectFocusInControls() {
  expect(controlsScreen()?.contains(document.activeElement)).toBe(true)
}

function button(name: string): HTMLElement {
  return screen.getByRole('button', { name })
}

function press(name: string) {
  return userEvent.click(button(name))
}

function formationButton(name: string): HTMLElement {
  return within(screen.getByRole('group', { name: 'My team' })).getByRole('button', { name })
}

function choose(name: string) {
  return userEvent.click(formationButton(name))
}

async function clearFromMenu() {
  await press('Menu')
  await userEvent.click(screen.getByRole('menuitem', { name: 'Clear' }))
}

function countDrawnPlayers(): number {
  return document.querySelectorAll('[data-player]:not([aria-hidden])').length
}

function main(): HTMLElement {
  return screen.getByRole('main')
}

afterEach(() => {
  drawing.isBroken = false
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('when the controls open by themselves', () => {
  it('opens when Normal mode comes on screen with an empty plan, with focus inside', () => {
    openAt('/')

    const controls = screen.getByRole('dialog', { name: 'Controls' })
    expectFocusInControls()
    expect(within(controls).getByRole('heading', { name: 'Controls' })).toBeInTheDocument()
    expect(formationButton('4-3-3')).toBeInTheDocument()
  })

  it('stays closed on desktop', () => {
    openAt('/', 1200)

    expect(controlsScreen()).not.toBeInTheDocument()
  })

  it('stays closed in FM mode', () => {
    openAt('/fm')

    expect(controlsScreen()).not.toBeInTheDocument()
  })

  it.each(['/fm', '/nothing-here'])('opens again on the way back from %s while the plan is still empty', async (path) => {
    const { goTo } = openAt('/')
    await press('Show pitch')

    goTo(path)
    expect(controlsScreen()).not.toBeInTheDocument()
    goTo('/')

    expect(controlsScreen()).toBeInTheDocument()
  })

  it('stays closed on the way back to a plan with a formation', async () => {
    const { goTo } = openAt('/')
    await choose('4-3-3')

    goTo('/fm')
    goTo('/')

    expect(controlsScreen()).not.toBeInTheDocument()
  })

  it('opens after "Try again" on a Normal mode that could not be drawn', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    drawing.isBroken = true
    openAt('/')
    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(controlsScreen()).not.toBeInTheDocument()

    drawing.isBroken = false
    await press('Try again')

    expect(controlsScreen()).toBeInTheDocument()
  })

  it('opens after Clear', async () => {
    openAt('/')
    await choose('4-3-3')

    await clearFromMenu()

    expectFocusInControls()
  })

  it('stays closed after Clear on desktop, even once the window narrows', async () => {
    openAt('/', 1440)
    await choose('4-3-3')

    await press('Clear')
    resizeWindowTo(390)

    expect(controlsScreen()).not.toBeInTheDocument()
  })

  it('stays closed when Undo empties the pitch', async () => {
    openAt('/')
    await choose('4-3-3')

    await press('Undo')

    expect(countDrawnPlayers()).toBe(0)
    expect(controlsScreen()).not.toBeInTheDocument()
  })
})

describe('opening and closing the controls', () => {
  it.each(['/', '/fm'])('opens from the settings icon at %s', async (path) => {
    openAt(path)
    if (path === '/') await press('Show pitch')

    await press('Controls')

    expectFocusInControls()
  })

  it('closes on "Show pitch", with focus on the settings icon', async () => {
    openAt('/')

    await press('Show pitch')

    expect(controlsScreen()).not.toBeInTheDocument()
    expect(button('Controls')).toHaveFocus()
  })

  it('closes on Escape, with focus on the settings icon', async () => {
    openAt('/')

    await userEvent.keyboard('{Escape}')

    expect(controlsScreen()).not.toBeInTheDocument()
    expect(button('Controls')).toHaveFocus()
  })

  it('closes the formation list on the first Escape and itself on the second', async () => {
    openAt('/')
    await choose('More')

    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(controlsScreen()).toBeInTheDocument()

    await userEvent.keyboard('{Escape}')
    expect(controlsScreen()).not.toBeInTheDocument()
  })

  it.each(['/', '/fm'])('closes when a formation is chosen at %s, with focus on the settings icon', async (path) => {
    openAt(path)
    if (path === '/fm') await press('Controls')

    await choose('4-2-3-1')

    expect(controlsScreen()).not.toBeInTheDocument()
    expect(button('Controls')).toHaveFocus()
  })

  it('closes when a formation is chosen from the list', async () => {
    openAt('/')
    await choose('More')

    await userEvent.click(screen.getByRole('option', { name: '4-4-2' }))

    expect(controlsScreen()).not.toBeInTheDocument()
    expect(button('Controls')).toHaveFocus()
    expect(countDrawnPlayers()).toBe(10)
  })

  it('closes when the chosen formation is chosen again', async () => {
    openAt('/')
    await choose('4-3-3')
    await press('Controls')

    await choose('4-3-3')

    expect(controlsScreen()).not.toBeInTheDocument()
  })

  it('closes when the window becomes desktop wide, with focus on the main area, and stays closed', () => {
    openAt('/')

    resizeWindowTo(1200)
    expect(controlsScreen()).not.toBeInTheDocument()
    expect(main()).toHaveFocus()

    resizeWindowTo(390)
    expect(controlsScreen()).not.toBeInTheDocument()
  })

  it('leaves the undo shortcut alone while open', async () => {
    openAt('/')
    await choose('4-3-3')
    await press('Controls')

    await userEvent.keyboard('{Control>}z{/Control}')
    await press('Show pitch')

    expect(countDrawnPlayers()).toBe(10)
  })
})

describe('the pitch behind the controls', () => {
  it('keeps showing the old spots after Clear until the screen has closed', async () => {
    openAt('/')
    await choose('4-3-3')

    await clearFromMenu()
    expect(countDrawnPlayers()).toBe(10)

    await press('Show pitch')
    expect(countDrawnPlayers()).toBe(0)
  })
})
