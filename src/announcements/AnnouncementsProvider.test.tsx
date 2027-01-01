import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ControlsScreenProvider } from '../controls-screen/ControlsScreenProvider'
import { useControlsScreen } from '../controls-screen/useControlsScreen'
import { AnnouncementsProvider } from './AnnouncementsProvider'
import { listAnnouncements } from './testHelpers'
import { useAnnounce } from './useAnnounce'

const MOST_ENTRIES_KEPT = 20

function Harness() {
  const announce = useAnnounce()
  const { open, close } = useControlsScreen()

  return (
    <>
      <button type="button" onClick={() => announce('Undone')}>
        Announce undo
      </button>
      <button type="button" onClick={() => announce('Redone')}>
        Announce redo
      </button>
      <button type="button" onClick={open}>
        Cover the pitch
      </button>
      <button type="button" onClick={close}>
        Uncover the pitch
      </button>
    </>
  )
}

function press(buttonName: string) {
  return userEvent.click(screen.getByRole('button', { name: buttonName }))
}

beforeEach(() => {
  vi.stubGlobal('innerWidth', 390)
  render(
    <ControlsScreenProvider>
      <AnnouncementsProvider>
        <Harness />
      </AnnouncementsProvider>
    </ControlsScreenProvider>,
  )
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('announcements', () => {
  it('has an empty log ready before anything happens', () => {
    expect(screen.getByRole('log')).toBeEmptyDOMElement()
  })

  it('adds each message as a new entry, even when it repeats, so that both are read out', async () => {
    await press('Announce undo')
    const first = screen.getByRole('log').firstElementChild

    await press('Announce undo')

    expect(listAnnouncements()).toEqual(['Undone', 'Undone'])
    expect(screen.getByRole('log').firstElementChild).toBe(first)
  })

  it('holds messages while the controls screen is open, then adds them in order', async () => {
    await press('Announce redo')
    await press('Cover the pitch')

    await press('Announce undo')
    await press('Announce redo')
    expect(listAnnouncements()).toEqual(['Redone'])

    await press('Uncover the pitch')
    expect(listAnnouncements()).toEqual(['Redone', 'Undone', 'Redone'])
  })

  it('drops the oldest entries, so the log does not keep growing', async () => {
    await press('Announce redo')
    for (let count = 0; count < MOST_ENTRIES_KEPT; count += 1) {
      await press('Announce undo')
    }

    expect(listAnnouncements()).toHaveLength(MOST_ENTRIES_KEPT)
    expect(listAnnouncements()).not.toContain('Redone')
  })
})
