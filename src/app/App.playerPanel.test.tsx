import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StrictMode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Router } from 'wouter'
import { memoryLocation } from 'wouter/memory-location'
import { resizeWindowTo } from '../testResizeWindow'
import { App } from './App'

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

function button(name: string | RegExp): HTMLElement {
  return screen.getByRole('button', { name })
}

function press(name: string | RegExp) {
  return userEvent.click(button(name))
}

function pressFormation(name: string) {
  return userEvent.click(within(screen.getByRole('group', { name: 'My team' })).getByRole('button', { name }))
}

function panel(title: string): HTMLElement {
  return screen.getByRole('region', { name: title })
}

function queryPanel(): HTMLElement | null {
  return screen.queryByRole('region')
}

const striker = () => button(/^Striker, ST, my team/)
const ball = () => button(/^Ball/)

function focus(element: HTMLElement): void {
  act(() => element.focus())
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('the player panel', () => {
  it('is not there until someone is selected', () => {
    openAt('/fm')

    expect(queryPanel()).not.toBeInTheDocument()
  })

  it('has the position and team of the selected player', async () => {
    openAt('/fm')

    await userEvent.click(striker())

    expect(panel('Striker')).toHaveTextContent('My team')
    expect(within(panel('Striker')).getByRole('button', { name: 'Close' })).toBeInTheDocument()
    expect(striker()).toHaveAttribute('aria-pressed', 'true')
  })

  it('says which side a player sharing a central position is on, in FM mode', async () => {
    openAt('/fm')

    await userEvent.click(button(/^Left centre back/))

    expect(panel('Left centre back')).toBeInTheDocument()
  })

  it('says Ball, with no team, for the ball', async () => {
    openAt('/')

    await userEvent.click(ball())

    expect(panel('Ball')).not.toHaveTextContent('My team')
  })

  it('changes with the selection', async () => {
    openAt('/fm')
    await userEvent.click(striker())

    await userEvent.click(button(/^Goalkeeper/))

    expect(panel('Goalkeeper')).toBeInTheDocument()
    expect(screen.getAllByRole('region')).toHaveLength(1)
  })

  it('keeps focus on the player who was clicked', async () => {
    openAt('/fm')

    await userEvent.click(striker())

    expect(striker()).toHaveFocus()
  })

  it('takes focus on Enter', async () => {
    openAt('/fm')
    focus(striker())

    await userEvent.keyboard('{Enter}')

    expect(within(panel('Striker')).getByRole('textbox', { name: 'Name' })).toHaveFocus()
  })

  it('gives focus back to the player when closed with its button', async () => {
    openAt('/fm')
    await userEvent.click(striker())

    await press('Close')

    expect(queryPanel()).not.toBeInTheDocument()
    expect(striker()).toHaveFocus()
    expect(striker()).toHaveAttribute('aria-pressed', 'false')
  })

  it('closes on Escape from anywhere, and gives focus back to the player', async () => {
    openAt('/fm')
    await userEvent.click(striker())
    focus(screen.getByRole('link', { name: 'Normal mode' }))

    await userEvent.keyboard('{Escape}')

    expect(queryPanel()).not.toBeInTheDocument()
    expect(striker()).toHaveFocus()
  })

  it('closes on an empty part of the pitch', async () => {
    openAt('/fm')
    await userEvent.click(striker())

    await userEvent.click(screen.getByTestId('grass'))

    expect(queryPanel()).not.toBeInTheDocument()
  })

  it('stays when a formation keeps the player on the pitch', async () => {
    openAt('/fm')
    await userEvent.click(striker())

    await pressFormation('4-2-3-1')

    expect(panel('Striker')).toBeInTheDocument()
  })

  it('goes when the player leaves the pitch, and does not come back with them', async () => {
    openAt('/')
    await pressFormation('4-3-3')
    await userEvent.click(striker())

    await press('Clear')
    expect(queryPanel()).not.toBeInTheDocument()

    await press('Undo')
    expect(queryPanel()).not.toBeInTheDocument()
  })

  it('passes focus to the first player, or the ball, when its player leaves while it has focus', async () => {
    openAt('/')
    await pressFormation('4-3-3')
    focus(striker())
    await userEvent.keyboard('{Enter}')
    focus(button('Close'))

    await userEvent.keyboard('{Control>}z{/Control}')

    expect(queryPanel()).not.toBeInTheDocument()
    await waitFor(() => expect(ball()).toHaveFocus())
  })

  it('is closed by switching mode', async () => {
    const { goTo } = openAt('/fm')
    await userEvent.click(striker())

    goTo('/')
    goTo('/fm')

    expect(queryPanel()).not.toBeInTheDocument()
  })
})

describe('where the panel is', () => {
  it.each([
    { path: '/', side: 'left' },
    { path: '/fm', side: 'right' },
  ])('is in the $side column on desktop, at $path', async ({ path, side }) => {
    openAt(path)
    if (path === '/') await pressFormation('4-3-3')

    await userEvent.click(striker())

    const order = panel('Striker').compareDocumentPosition(screen.getByRole('group', { name: /^Pitch/ }))
    expect(order).toBe(side === 'left' ? Node.DOCUMENT_POSITION_FOLLOWING : Node.DOCUMENT_POSITION_PRECEDING)
  })

  it('is after the pitch on mobile, in both modes', async () => {
    openAt('/fm', 390)

    await userEvent.click(striker())

    const order = panel('Striker').compareDocumentPosition(screen.getByRole('group', { name: /^Pitch/ }))
    expect(order).toBe(Node.DOCUMENT_POSITION_PRECEDING)
  })

  it('stays open when the window crosses the desktop width', async () => {
    openAt('/fm', 390)
    await userEvent.click(striker())

    resizeWindowTo(1200)

    expect(panel('Striker')).toBeInTheDocument()
  })
})

describe('Escape while something else is open', () => {
  it('closes the controls screen first, and keeps the player selected', async () => {
    openAt('/fm', 390)
    await userEvent.click(striker())
    await press('Controls')

    await userEvent.keyboard('{Escape}')

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(panel('Striker')).toBeInTheDocument()
  })

  it('closes the formation list first', async () => {
    openAt('/fm')
    await userEvent.click(striker())
    await pressFormation('More')

    await userEvent.keyboard('{Escape}')

    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(panel('Striker')).toBeInTheDocument()
  })

  it('closes the menu first', async () => {
    openAt('/fm', 390)
    await userEvent.click(striker())
    await press('Menu')

    await userEvent.keyboard('{Escape}')

    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    expect(panel('Striker')).toBeInTheDocument()
  })
})
