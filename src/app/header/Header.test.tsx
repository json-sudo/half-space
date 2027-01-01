import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { listAnnouncements } from '../../announcements/testHelpers'
import { resizeWindowTo } from '../../testResizeWindow'
import { expectDisabledButFocusable, headerButton, listHeaderButtons, openHeaderAt, press, textOf } from './testHelpers'

const mobile = { windowWidth: 390 }

function listMenuItems(): (string | null)[] {
  return screen.getAllByRole('menuitem').map((item) => item.textContent)
}

function menuItem(name: string): HTMLElement {
  return screen.getByRole('menuitem', { name })
}

function confirmReset(): Promise<void> {
  return userEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Reset' }))
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('what the header shows', () => {
  it.each([
    { path: '/', windowWidth: 1200, buttons: ['Undo', 'Redo', 'Reset', 'Clear'] },
    { path: '/', windowWidth: 1199, buttons: ['Undo', 'Redo', 'Controls', 'Menu'] },
    { path: '/fm', windowWidth: 1200, buttons: ['Reset'] },
    { path: '/fm', windowWidth: 1199, buttons: ['Controls', 'Menu'] },
    { path: '/nothing-here', windowWidth: 1200, buttons: [] },
    { path: '/nothing-here', windowWidth: 1199, buttons: [] },
  ])('has the buttons $buttons at $path when $windowWidth px wide', ({ path, windowWidth, buttons }) => {
    openHeaderAt(path, { windowWidth })

    expect(listHeaderButtons()).toEqual(buttons)
  })

  it.each([
    { path: '/', items: ['Reset', 'Clear'] },
    { path: '/fm', items: ['Reset'] },
  ])('holds $items in the menu at $path', async ({ path, items }) => {
    openHeaderAt(path, mobile)

    await press('Menu')

    expect(listMenuItems()).toEqual(items)
  })

  it('shows the name of each icon on hover', () => {
    openHeaderAt('/')

    for (const name of ['Undo', 'Redo', 'Reset', 'Clear']) {
      expect(headerButton(name)).toHaveAttribute('title', name)
    }
  })

  it.each([
    { windowWidth: 390, normalModeText: 'Normal', fmModeText: 'FM' },
    { windowWidth: 1440, normalModeText: 'Normal mode', fmModeText: 'FM mode' },
  ])('reads both mode links in full at $windowWidth px, whatever they show', ({ windowWidth, normalModeText, fmModeText }) => {
    openHeaderAt('/', { windowWidth })

    expect(screen.getByRole('link', { name: 'Normal mode' })).toHaveTextContent(new RegExp(`^${normalModeText}$`))
    expect(screen.getByRole('link', { name: 'FM mode' })).toHaveTextContent(new RegExp(`^${fmModeText}$`))
  })

  it('closes the menu and shows the buttons when the window becomes desktop wide', async () => {
    openHeaderAt('/', mobile)
    await press('Menu')

    resizeWindowTo(1200)

    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    expect(listHeaderButtons()).toEqual(['Undo', 'Redo', 'Reset', 'Clear'])
  })
})

describe('Undo, Redo, Reset and Clear in Normal mode', () => {
  it('are disabled while there is nothing for them to do', () => {
    openHeaderAt('/')

    for (const name of ['Undo', 'Redo', 'Reset', 'Clear']) {
      expectDisabledButFocusable(headerButton(name))
    }
  })

  it('can all be reached with Tab while disabled', async () => {
    openHeaderAt('/')
    await userEvent.tab()
    await userEvent.tab()

    for (const name of ['Undo', 'Redo', 'Reset', 'Clear']) {
      await userEvent.tab()
      expect(headerButton(name)).toHaveFocus()
    }
  })

  it('keeps focus on a button that disables itself, where pressing again does nothing', async () => {
    openHeaderAt('/')
    await press('Choose 4-4-2')

    await press('Undo')
    expectDisabledButFocusable(headerButton('Undo'))
    expect(headerButton('Undo')).toHaveFocus()

    await userEvent.keyboard('{Enter}')

    expect(textOf('formation')).toBe('none')
    expect(headerButton('Redo')).not.toHaveAttribute('aria-disabled')
  })

  it('undoes and redoes the last change', async () => {
    openHeaderAt('/')
    await press('Choose 4-4-2')
    expectDisabledButFocusable(headerButton('Redo'))

    await press('Undo')
    expect(textOf('formation')).toBe('none')

    await press('Redo')
    expect(textOf('formation')).toBe('4-4-2')
  })

  it('puts a moved player back with Reset', async () => {
    openHeaderAt('/')
    await press('Choose 4-4-2')
    const inFormation = textOf('moved-player')
    expectDisabledButFocusable(headerButton('Reset'))
    await press('Move a player')

    await press('Reset')

    expect(textOf('moved-player')).toBe(inFormation)
    expectDisabledButFocusable(headerButton('Reset'))
    expect(listAnnouncements()).toEqual(['Formation reset'])
  })

  it('empties the pitch with Clear', async () => {
    openHeaderAt('/')
    await press('Choose 4-4-2')

    await press('Clear')

    expect(textOf('formation')).toBe('none')
    expectDisabledButFocusable(headerButton('Clear'))
  })

  it('disables the menu items that have nothing to do', async () => {
    openHeaderAt('/', mobile)
    await press('Choose 4-4-2')

    await press('Menu')

    expect(menuItem('Reset')).toHaveAttribute('aria-disabled', 'true')
    expect(menuItem('Clear')).not.toHaveAttribute('aria-disabled')
  })

  it('lets the arrow keys reach disabled menu items', async () => {
    openHeaderAt('/', mobile)
    headerButton('Menu').focus()

    await userEvent.keyboard('{Enter}')
    await waitFor(() => expect(menuItem('Reset')).toHaveFocus())
    await userEvent.keyboard('{ArrowDown}')

    expect(menuItem('Clear')).toHaveFocus()
  })

  it.each(['{Enter}', ' '])('does nothing and stays open on "%s" on a disabled menu item', async (key) => {
    openHeaderAt('/', { ...mobile, hasModeCrashed: true })
    await press('Choose 4-4-2')
    headerButton('Menu').focus()
    await userEvent.keyboard('{Enter}')
    await waitFor(() => expect(menuItem('Reset')).toHaveFocus())
    await userEvent.keyboard('{ArrowDown}')

    await userEvent.keyboard(key)

    expect(textOf('formation')).toBe('4-4-2')
    expect(screen.getByRole('menu')).toBeInTheDocument()
  })

  it('does nothing and stays open on a click on a disabled menu item', async () => {
    openHeaderAt('/', { ...mobile, hasModeCrashed: true })
    await press('Choose 4-4-2')
    await press('Menu')

    await userEvent.click(menuItem('Clear'))

    expect(textOf('formation')).toBe('4-4-2')
    expect(screen.getByRole('menu')).toBeInTheDocument()
  })

  it('acts from the menu and gives focus back to the menu button', async () => {
    openHeaderAt('/', mobile)
    await press('Choose 4-4-2')
    await press('Menu')

    await userEvent.click(menuItem('Clear'))

    expect(textOf('formation')).toBe('none')
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    await waitFor(() => expect(headerButton('Menu')).toHaveFocus())
  })
})

describe('Reset in FM mode', () => {
  it('is disabled until there is something to put back', async () => {
    openHeaderAt('/fm')
    expectDisabledButFocusable(headerButton('Reset'))
    await press('Name the goalkeeper')

    await press('Reset')
    await confirmReset()

    expect(textOf('fm-goalkeeper')).toBe('unnamed')
  })

  it('acts from the menu', async () => {
    openHeaderAt('/fm', mobile)
    await press('Name the goalkeeper')
    await press('Menu')

    await userEvent.click(menuItem('Reset'))
    await confirmReset()

    expect(textOf('fm-goalkeeper')).toBe('unnamed')
  })
})

describe('while a mode shows its crash message', () => {
  it('disables Undo, Redo, Reset and Clear although there is something to do', async () => {
    openHeaderAt('/', { hasModeCrashed: true })
    await press('Choose 4-4-2')
    await press('Move a player')

    for (const name of ['Undo', 'Redo', 'Reset', 'Clear']) {
      expectDisabledButFocusable(headerButton(name))
    }
  })

  it('does nothing when a disabled button is pressed', async () => {
    openHeaderAt('/', { hasModeCrashed: true })
    await press('Choose 4-4-2')
    await press('Move a player')
    const moved = textOf('moved-player')

    for (const name of ['Undo', 'Redo', 'Reset', 'Clear']) {
      await userEvent.click(headerButton(name))
      await userEvent.keyboard('{Enter}')
      await userEvent.keyboard(' ')
    }

    expect(textOf('moved-player')).toBe(moved)
    expect(textOf('formation')).toBe('4-4-2')
  })

  it('disables the menu items', async () => {
    openHeaderAt('/', { ...mobile, hasModeCrashed: true })
    await press('Choose 4-4-2')
    await press('Move a player')

    await press('Menu')

    const menu = screen.getByRole('menu')
    for (const item of within(menu).getAllByRole('menuitem')) {
      expect(item).toHaveAttribute('aria-disabled', 'true')
    }
  })

  it('disables Reset in FM mode', async () => {
    openHeaderAt('/fm', { hasModeCrashed: true })

    await press('Name the goalkeeper')
    await userEvent.click(headerButton('Reset'))

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expectDisabledButFocusable(headerButton('Reset'))
    expect(textOf('fm-goalkeeper')).toBe('Raya')
  })
})
