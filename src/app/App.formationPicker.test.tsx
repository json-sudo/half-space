import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Router } from 'wouter'
import { memoryLocation } from 'wouter/memory-location'
import { App } from './App'

function openAt(path: string) {
  vi.stubGlobal('innerWidth', 1440)
  render(
    <Router hook={memoryLocation({ path }).hook}>
      <App />
    </Router>,
  )
}

function button(name: string): HTMLElement {
  return within(screen.getByRole('group', { name: 'My team' })).getByRole('button', { name })
}

function press(element: HTMLElement) {
  return userEvent.click(element)
}

async function chooseFromList(formationName: string) {
  await press(button('More'))
  await press(screen.getByRole('option', { name: formationName }))
}

function listLabels(): (string | null)[] {
  return [...document.querySelectorAll('[data-player]:not([aria-hidden]) text')].map((label) => label.textContent)
}

function undo(): HTMLElement {
  return within(screen.getByRole('banner')).getByRole('button', { name: 'Undo' })
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('the formation picker in Normal mode', () => {
  it('starts with no formation chosen', () => {
    openAt('/')

    expect(button('4-3-3')).toHaveAttribute('aria-pressed', 'false')
    expect(button('4-2-3-1')).toHaveAttribute('aria-pressed', 'false')
    expect(button('More')).toHaveAttribute('aria-pressed', 'false')
  })

  it('puts my team on the pitch in the chosen formation', async () => {
    openAt('/')

    await chooseFromList('4-4-2')

    expect(listLabels()).toHaveLength(10)
    expect(listLabels()).toEqual(expect.arrayContaining(['LM', 'RM', 'ST']))
    expect(button('4-4-2')).toHaveAttribute('aria-pressed', 'true')
  })

  it('adds no undo step when the chosen formation is chosen again and nobody has moved', async () => {
    openAt('/')
    await press(button('4-3-3'))
    await press(button('4-3-3'))

    await press(undo())

    expect(listLabels()).toEqual([])
    expect(undo()).toHaveAttribute('aria-disabled', 'true')
  })
})

describe('the undo shortcut while a formation is being searched for', () => {
  it.each(['{Control>}z{/Control}', '{Meta>}z{/Meta}'])('leaves the plan alone on %s', async (keys) => {
    openAt('/')
    await press(button('4-3-3'))
    await press(button('More'))
    await userEvent.keyboard('44')

    await userEvent.keyboard(keys)

    expect(listLabels()).toHaveLength(10)
  })
})

describe('the formation picker in FM mode', () => {
  it('starts with 4-3-3 chosen', () => {
    openAt('/fm')

    expect(button('4-3-3')).toHaveAttribute('aria-pressed', 'true')
  })

  it('moves my team into the chosen formation', async () => {
    openAt('/fm')

    await chooseFromList('4-4-2')

    expect(listLabels()).toHaveLength(11)
    expect(listLabels()).toEqual(expect.arrayContaining(['ML', 'MR']))
    expect(button('4-4-2')).toHaveAttribute('aria-pressed', 'true')
    expect(button('4-3-3')).toHaveAttribute('aria-pressed', 'false')
  })

  it('offers the FM mode formations', async () => {
    openAt('/fm')

    await press(button('More'))

    expect(screen.getByRole('option', { name: '4-2-3-1 narrow' })).toBeInTheDocument()
  })
})
