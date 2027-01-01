import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StrictMode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Router } from 'wouter'
import { memoryLocation } from 'wouter/memory-location'
import { listAnnouncements } from '../announcements/testHelpers'
import { App } from './App'

function openAt(path: string, windowWidth = 1440) {
  vi.stubGlobal('innerWidth', windowWidth)
  render(
    <StrictMode>
      <Router hook={memoryLocation({ path }).hook}>
        <App />
      </Router>
    </StrictMode>,
  )
}

function choose(name: string) {
  return userEvent.click(within(screen.getByRole('group', { name: 'My team' })).getByRole('button', { name }))
}

async function chooseFromList(formationName: string) {
  await choose('More')
  await userEvent.click(screen.getByRole('option', { name: formationName }))
}

function press(name: string) {
  return userEvent.click(screen.getByRole('button', { name }))
}

async function clearFromMenu() {
  await press('Menu')
  await userEvent.click(screen.getByRole('menuitem', { name: 'Clear' }))
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('choosing a formation', () => {
  it.each(['/', '/fm'])('announces my team and the formation at %s', async (path) => {
    openAt(path)

    await choose('4-3-3')

    expect(listAnnouncements()).toEqual(['My team, 4-3-3'])
  })

  it('announces it again when the chosen formation is chosen again', async () => {
    openAt('/')

    await choose('4-3-3')
    await choose('4-3-3')

    expect(listAnnouncements()).toEqual(['My team, 4-3-3', 'My team, 4-3-3'])
  })

  it('uses the name the mode shows, for a formation from the list', async () => {
    openAt('/fm')

    await chooseFromList('4-3-3 (2 DM)')

    expect(listAnnouncements()).toEqual(['My team, 4-3-3 (2 DM)'])
  })
})

describe('Undo and Redo', () => {
  it('reads out both of two undos in a row', async () => {
    openAt('/')
    await choose('4-3-3')
    await choose('4-2-3-1')

    await press('Undo')
    await press('Undo')

    expect(listAnnouncements().slice(2)).toEqual(['Undone', 'Undone'])
  })

  it('announces a redo', async () => {
    openAt('/')
    await choose('4-3-3')
    await press('Undo')

    await press('Redo')

    expect(listAnnouncements().slice(1)).toEqual(['Undone', 'Redone'])
  })

  it('announces undo and redo made with their shortcuts', async () => {
    openAt('/')
    await choose('4-3-3')

    await userEvent.keyboard('{Control>}z{/Control}')
    await userEvent.keyboard('{Control>}{Shift>}z{/Shift}{/Control}')

    expect(listAnnouncements().slice(1)).toEqual(['Undone', 'Redone'])
  })

  it('says nothing when there is nothing to undo or redo', async () => {
    openAt('/')

    await press('Undo')
    await press('Redo')
    await userEvent.keyboard('{Control>}z{/Control}')
    await userEvent.keyboard('{Control>}{Shift>}z{/Shift}{/Control}')

    expect(listAnnouncements()).toEqual([])
  })
})

describe('Clear', () => {
  it('announces that the pitch is cleared', async () => {
    openAt('/')
    await choose('4-3-3')

    await press('Clear')

    expect(listAnnouncements().slice(1)).toEqual(['Pitch cleared'])
  })

  it('waits on mobile for the controls screen it opens to close', async () => {
    openAt('/', 390)
    await choose('4-3-3')

    await clearFromMenu()
    expect(listAnnouncements()).toEqual(['My team, 4-3-3'])

    await press('Show pitch')
    expect(listAnnouncements()).toEqual(['My team, 4-3-3', 'Pitch cleared'])
  })

  it('is read out before a formation chosen in that controls screen', async () => {
    openAt('/', 390)
    await choose('4-3-3')
    await clearFromMenu()

    await choose('4-2-3-1')

    expect(listAnnouncements()).toEqual(['My team, 4-3-3', 'Pitch cleared', 'My team, 4-2-3-1'])
  })
})
