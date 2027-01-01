import { fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { openHeaderAt, press, textOf } from './testHelpers'

const UNDO_KEYS = ['{Control>}z{/Control}', '{Meta>}z{/Meta}']
const REDO_KEYS = ['{Control>}{Shift>}z{/Shift}{/Control}', '{Meta>}{Shift>}Z{/Shift}{/Meta}']

function appendToPage(html: string): HTMLElement {
  const holder = document.createElement('div')
  holder.innerHTML = html
  document.body.append(holder)
  const element = holder.firstElementChild
  if (!(element instanceof HTMLElement)) {
    throw new Error(`No element in ${html}`)
  }

  return element
}

afterEach(() => {
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

describe('the undo and redo shortcuts in Normal mode', () => {
  it.each(UNDO_KEYS)('undoes on %s', async (keys) => {
    openHeaderAt('/')
    await press('Choose 4-4-2')

    await userEvent.keyboard(keys)

    expect(textOf('formation')).toBe('none')
  })

  it.each(REDO_KEYS)('redoes on %s', async (keys) => {
    openHeaderAt('/')
    await press('Choose 4-4-2')
    await userEvent.keyboard('{Control>}z{/Control}')

    await userEvent.keyboard(keys)

    expect(textOf('formation')).toBe('4-4-2')
  })

  it.each(['z', '{Control>}{Alt>}z{/Alt}{/Control}', '{Control>}y{/Control}'])('does nothing on %s', async (keys) => {
    openHeaderAt('/')
    await press('Choose 4-4-2')

    await userEvent.keyboard(keys)

    expect(textOf('formation')).toBe('4-4-2')
  })

  it('stops the browser from also acting on the keys', async () => {
    openHeaderAt('/')

    const isLeftToBrowser = fireEvent.keyDown(document.body, { key: 'z', ctrlKey: true })

    expect(isLeftToBrowser).toBe(false)
  })

  it.each(['<input />', '<input type="search" />', '<textarea></textarea>', '<div contenteditable="true" tabindex="0"></div>'])(
    'is left to the browser while typing in %s',
    async (field) => {
      openHeaderAt('/')
      await press('Choose 4-4-2')
      const element = appendToPage(field)
      element.focus()

      const isLeftToBrowser = fireEvent.keyDown(element, { key: 'z', ctrlKey: true })

      expect(isLeftToBrowser).toBe(true)
      expect(textOf('formation')).toBe('4-4-2')
    },
  )

  it('still works with focus on a checkbox, which takes no typing', async () => {
    openHeaderAt('/')
    await press('Choose 4-4-2')
    const checkbox = appendToPage('<input type="checkbox" />')
    checkbox.focus()

    fireEvent.keyDown(checkbox, { key: 'z', ctrlKey: true })

    expect(textOf('formation')).toBe('none')
  })

  it.each(['dialog', 'alertdialog', 'menu'])('does nothing while a %s is open', async (role) => {
    openHeaderAt('/')
    await press('Choose 4-4-2')
    appendToPage(`<div role="${role}"></div>`)

    await userEvent.keyboard('{Control>}z{/Control}')

    expect(textOf('formation')).toBe('4-4-2')
  })

  it('does nothing while the header menu is open', async () => {
    openHeaderAt('/', { windowWidth: 390 })
    await press('Choose 4-4-2')
    await press('Menu')

    await userEvent.keyboard('{Control>}z{/Control}')
    await userEvent.keyboard('{Escape}')

    expect(textOf('formation')).toBe('4-4-2')
  })

  it('does nothing in FM mode', async () => {
    openHeaderAt('/fm')
    await press('Choose 4-4-2')

    await userEvent.keyboard('{Control>}z{/Control}')

    expect(textOf('formation')).toBe('4-4-2')
  })

  it('does nothing while the mode shows its crash message', async () => {
    openHeaderAt('/', { hasModeCrashed: true })
    await press('Choose 4-4-2')

    await userEvent.keyboard('{Control>}z{/Control}')

    expect(textOf('formation')).toBe('4-4-2')
  })
})
