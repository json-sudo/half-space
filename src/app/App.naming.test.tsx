import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StrictMode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Router } from 'wouter'
import { memoryLocation } from 'wouter/memory-location'
import { listAnnouncements } from '../announcements/testHelpers'
import { App } from './App'

const TOO_LONG = 'Use a first or last name only'
const FIFTEEN = 'Bruno Guimaraes'

function openAt(path: string) {
  vi.stubGlobal('innerWidth', 1440)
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

async function openNormalModeWithPlayers() {
  const app = openAt('/')
  await userEvent.click(within(screen.getByRole('group', { name: 'My team' })).getByRole('button', { name: '4-3-3' }))

  return app
}

function button(name: string | RegExp): HTMLElement {
  return screen.getByRole('button', { name })
}

const striker = () => button(/(^Striker, ST|, striker), my team/)
const goalkeeper = () => button(/(^Goalkeeper, GK|, goalkeeper), my team/)

function nameBox(): HTMLInputElement {
  return screen.getByRole('textbox', { name: 'Name' })
}

function focus(element: HTMLElement): void {
  act(() => element.focus())
}

async function openStrikerByKeyboard() {
  focus(striker())
  await userEvent.keyboard('{Enter}')
}

async function nameStriker(typed: string) {
  await openStrikerByKeyboard()
  await userEvent.clear(nameBox())
  await userEvent.type(nameBox(), `${typed}{Enter}`, { skipClick: true })
}

function strikerName(): string {
  return striker().getAttribute('aria-label')?.split(',')[0] ?? ''
}

function compose(box: HTMLInputElement, typed: string): void {
  fireEvent.compositionStart(box)
  fireEvent.change(box, { target: { value: typed } })
}

async function openBox() {
  openAt('/fm')
  await userEvent.click(striker())
  await userEvent.click(nameBox())
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('the name box', () => {
  it.each(['/', '/fm'])('is in the panel of a selected player, at %s', async (path) => {
    if (path === '/') await openNormalModeWithPlayers()
    else openAt(path)

    await userEvent.click(striker())

    expect(within(screen.getByRole('region', { name: 'Striker' })).getByRole('textbox', { name: 'Name' })).toHaveValue('')
  })

  it('is not in the ball panel, where Enter goes to the close button', async () => {
    openAt('/')
    focus(button(/^Ball/))

    await userEvent.keyboard('{Enter}')

    expect(screen.queryByRole('textbox', { name: 'Name' })).not.toBeInTheDocument()
    expect(button('Close')).toHaveFocus()
  })

  it('is not given focus by a click, so a phone keeps its keyboard closed', async () => {
    openAt('/fm')

    await userEvent.click(striker())

    expect(striker()).toHaveFocus()
    expect(nameBox()).not.toHaveFocus()
  })

  it('takes focus on Enter, with any name already there selected', async () => {
    openAt('/fm')
    await nameStriker('Saka')

    await openStrikerByKeyboard()
    await userEvent.keyboard('Rice')

    expect(nameBox()).toHaveFocus()
    expect(nameBox()).toHaveValue('Rice')
  })
})

describe('saving a name', () => {
  it('happens on Enter, which goes back to the player', async () => {
    openAt('/fm')

    await nameStriker('Saka')

    expect(strikerName()).toBe('Saka')
    expect(striker()).toHaveFocus()
    expect(nameBox()).toHaveValue('Saka')
  })

  it('happens on leaving the box', async () => {
    openAt('/fm')
    await userEvent.click(striker())
    await userEvent.type(nameBox(), 'Saka')

    await userEvent.tab()

    expect(strikerName()).toBe('Saka')
  })

  it.each([
    { way: 'a click on the grass', leave: () => userEvent.click(screen.getByTestId('grass')) },
    { way: 'the close button', leave: () => userEvent.click(button('Close')) },
    { way: 'a click on another player', leave: () => userEvent.click(goalkeeper()) },
  ])('happens on $way', async ({ leave }) => {
    openAt('/fm')
    await userEvent.click(striker())
    await userEvent.type(nameBox(), 'Saka')

    await leave()

    expect(strikerName()).toBe('Saka')
  })

  it('shows the next player their own name', async () => {
    openAt('/fm')
    await userEvent.click(striker())
    await userEvent.type(nameBox(), 'Saka')

    await userEvent.click(goalkeeper())

    expect(nameBox()).toHaveValue('')
  })

  it('happens when the box goes away while it is still being typed in', async () => {
    const { goTo } = openAt('/fm')
    await userEvent.click(striker())
    await userEvent.type(nameBox(), 'Saka')

    goTo('/')
    goTo('/fm')

    expect(strikerName()).toBe('Saka')
  })

  it('drops the spaces at both ends, in the box too', async () => {
    openAt('/fm')

    await nameStriker('  Saka  ')

    expect(nameBox()).toHaveValue('Saka')
    expect(strikerName()).toBe('Saka')
  })

  it('removes the name when the box is emptied', async () => {
    openAt('/fm')
    await nameStriker('Saka')

    await openStrikerByKeyboard()
    await userEvent.keyboard('{Backspace}{Enter}')

    expect(strikerName()).toBe('Striker')
  })

  it('is one undo step', async () => {
    await openNormalModeWithPlayers()
    await nameStriker('Saka')

    await userEvent.click(button('Undo'))

    expect(strikerName()).toBe('Striker')
    expect(nameBox()).toHaveValue('')
    await userEvent.click(button('Redo'))
    expect(nameBox()).toHaveValue('Saka')
  })

  it.each([
    { kind: 'the same', typed: 'Saka' },
    { kind: 'the same apart from spaces at the ends', typed: ' Saka ' },
  ])('adds no undo step when the name is $kind', async ({ typed }) => {
    await openNormalModeWithPlayers()
    await nameStriker('Saka')

    await nameStriker(typed)
    await userEvent.click(button('Undo'))

    expect(strikerName()).toBe('Striker')
  })

  it('switches Reset on in FM mode, which takes the name away again', async () => {
    openAt('/fm')
    await nameStriker('Saka')

    await userEvent.click(button('Reset'))
    await userEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Reset' }))

    expect(strikerName()).toBe('Striker')
    expect(nameBox()).toHaveValue('')
  })
})

describe('Escape in the name box', () => {
  it('first brings the old name back, then closes the panel', async () => {
    openAt('/fm')
    await nameStriker('Saka')
    await openStrikerByKeyboard()
    await userEvent.keyboard('Rice')

    await userEvent.keyboard('{Escape}')

    expect(nameBox()).toHaveValue('Saka')
    expect(nameBox()).toHaveFocus()
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('region')).not.toBeInTheDocument()
    expect(striker()).toHaveFocus()
    expect(strikerName()).toBe('Saka')
  })

  it('closes the panel straight away when nothing has been typed', async () => {
    openAt('/fm')
    await openStrikerByKeyboard()

    await userEvent.keyboard('{Escape}')

    expect(screen.queryByRole('region')).not.toBeInTheDocument()
    expect(striker()).toHaveFocus()
  })
})

describe('the 15 character limit', () => {
  it('leaves out a 16th character and says why', async () => {
    await openBox()
    await userEvent.keyboard(FIFTEEN)
    expect(screen.queryByText(TOO_LONG, { selector: 'span' })).not.toBeInTheDocument()

    await userEvent.keyboard('x')

    expect(nameBox()).toHaveValue(FIFTEEN)
    expect(nameBox()).toHaveAccessibleDescription(TOO_LONG)
  })

  it('reads the message out once', async () => {
    await openBox()

    await userEvent.keyboard(`${FIFTEEN}xyz`)

    expect(listAnnouncements()).toEqual([TOO_LONG])
  })

  it('keeps as much of a paste as fits', async () => {
    await openBox()

    await userEvent.paste('Alexander Oxlade-Chamberlain')

    expect(nameBox()).toHaveValue('Alexander Oxlad')
    expect(nameBox()).toHaveAccessibleDescription(TOO_LONG)
  })

  it('leaves the caret where the character was typed', async () => {
    await openBox()
    await userEvent.keyboard(FIFTEEN)
    nameBox().setSelectionRange(5, 5)

    await userEvent.keyboard('x')

    expect(nameBox().selectionStart).toBe(5)
    expect(nameBox()).toHaveValue(FIFTEEN)
  })

  it('stops saying why once a character is deleted', async () => {
    await openBox()
    await userEvent.keyboard(`${FIFTEEN}x`)

    await userEvent.keyboard('{Backspace}')

    expect(nameBox()).not.toHaveAccessibleDescription()
  })

  it('stops saying why once the box is left', async () => {
    await openBox()
    await userEvent.keyboard(`${FIFTEEN}x`)

    await userEvent.tab()

    expect(nameBox()).not.toHaveAccessibleDescription()
  })

  it('waits for an input method to finish before it cuts', async () => {
    await openBox()

    compose(nameBox(), 'Alexander Oxlade')
    expect(nameBox()).toHaveValue('Alexander Oxlade')
    fireEvent.compositionEnd(nameBox())

    expect(nameBox()).toHaveValue('Alexander Oxlad')
    expect(nameBox()).toHaveAccessibleDescription(TOO_LONG)
  })

  it('leaves Enter and Escape to the input method while it is working', async () => {
    await openBox()
    compose(nameBox(), 'Saka')

    fireEvent.keyDown(nameBox(), { key: 'Enter', isComposing: true })
    fireEvent.keyDown(nameBox(), { key: 'Escape', isComposing: true })

    expect(nameBox()).toHaveFocus()
    expect(nameBox()).toHaveValue('Saka')
    expect(strikerName()).toBe('Striker')
  })
})
