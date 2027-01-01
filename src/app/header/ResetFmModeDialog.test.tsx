import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { listAnnouncements } from '../../announcements/testHelpers'
import { resizeWindowTo } from '../../testResizeWindow'
import { headerButton, openHeaderAt, press, textOf } from './testHelpers'

const WARNING = "This removes all names and puts players and roles back to the start. You can't undo it."

const sizes = [
  { size: 'desktop', windowWidth: 1440, opener: 'Reset' },
  { size: 'mobile', windowWidth: 390, opener: 'Menu' },
]

function queryDialog(): HTMLElement | null {
  return screen.queryByRole('alertdialog', { name: 'Reset FM mode?' })
}

function dialog(): HTMLElement {
  return screen.getByRole('alertdialog', { name: 'Reset FM mode?' })
}

function dialogButton(name: string): HTMLElement {
  return within(dialog()).getByRole('button', { name })
}

async function askToReset(windowWidth: number): Promise<void> {
  openHeaderAt('/fm', { windowWidth })
  await press('Name the goalkeeper')
  if (windowWidth >= 1200) {
    await press('Reset')
    return
  }
  await press('Menu')
  await userEvent.click(screen.getByRole('menuitem', { name: 'Reset' }))
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe.each(sizes)('Reset in FM mode on $size', ({ windowWidth, opener }) => {
  it('asks first, with focus on "Cancel", and changes nothing yet', async () => {
    await askToReset(windowWidth)

    expect(dialog()).toHaveAccessibleDescription(WARNING)
    await waitFor(() => expect(dialogButton('Cancel')).toHaveFocus())
    expect(textOf('fm-goalkeeper')).toBe('Raya')
  })

  it.each([
    { way: '"Cancel"', cancel: () => userEvent.click(dialogButton('Cancel')) },
    { way: 'Escape', cancel: () => userEvent.keyboard('{Escape}') },
  ])('changes and announces nothing on $way, and gives focus back', async ({ cancel }) => {
    await askToReset(windowWidth)

    await cancel()

    expect(queryDialog()).not.toBeInTheDocument()
    expect(textOf('fm-goalkeeper')).toBe('Raya')
    expect(listAnnouncements()).toEqual([])
    await waitFor(() => expect(headerButton(opener)).toHaveFocus())
  })

  it('resets on "Reset", announces it and gives focus back', async () => {
    await askToReset(windowWidth)

    await userEvent.click(dialogButton('Reset'))

    expect(queryDialog()).not.toBeInTheDocument()
    expect(textOf('fm-goalkeeper')).toBe('unnamed')
    expect(listAnnouncements()).toEqual(['Formation reset'])
    await waitFor(() => expect(headerButton(opener)).toHaveFocus())
  })
})

describe('the question before Reset in FM mode', () => {
  it('stays open on a click outside it', async () => {
    await askToReset(1440)
    const backdrop = document.body.querySelector('[data-rac]:has([role="alertdialog"])')
    if (!backdrop) {
      throw new Error('There is nothing behind the dialog')
    }

    await userEvent.click(backdrop)

    expect(dialog()).toBeInTheDocument()
    expect(textOf('fm-goalkeeper')).toBe('Raya')
  })

  it('stays open when the window becomes desktop wide', async () => {
    await askToReset(390)

    resizeWindowTo(1200)

    expect(dialog()).toBeInTheDocument()
  })
})
