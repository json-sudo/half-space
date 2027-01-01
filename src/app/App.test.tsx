import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Router } from 'wouter'
import { memoryLocation } from 'wouter/memory-location'
import { App } from './App'

const fmModeMock = vi.hoisted(() => ({ isBroken: false }))

vi.mock('../fm-mode/FmMode', () => ({
  FmMode: () => {
    if (fmModeMock.isBroken) {
      throw new Error('FM mode broke')
    }
    return <h1>FM mode</h1>
  },
}))

function openAt(path: string) {
  vi.stubGlobal('innerWidth', 1440)
  render(
    <Router hook={memoryLocation({ path }).hook}>
      <App />
    </Router>,
  )
}

beforeEach(() => {
  fmModeMock.isBroken = false
  document.title = ''
})

afterEach(() => {
  vi.unstubAllGlobals()
})

it.each([
  ['/', 'Normal mode'],
  ['/fm', 'FM mode'],
  ['/nothing-here', 'Page not found'],
  ['/FM', 'Page not found'],
])('shows the right screen at %s', (path, heading) => {
  openAt(path)

  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(heading)
  expect(document.title).toBe(`${heading} - half-space`)
})

describe('when a mode crashes', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    fmModeMock.isBroken = true
  })

  it('still gives the tab the title of that mode', () => {
    openAt('/fm')

    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(document.title).toBe('FM mode - half-space')
  })

  it('leaves the other mode working', async () => {
    openAt('/fm')

    await userEvent.click(screen.getByRole('link', { name: 'Normal mode' }))

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Normal mode')
  })
})

it('keeps focus in the page after leaving the error page', async () => {
  openAt('/nothing-here')

  await userEvent.click(screen.getByRole('link', { name: 'Go to Normal mode' }))

  expect(screen.getByRole('main')).toHaveFocus()
})
