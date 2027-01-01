import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { CrashBoundary } from './CrashBoundary'

it('shows "Try again" after a crash, which brings the mode back', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  let isBroken = true
  function Mode() {
    if (isBroken) {
      throw new Error('secret technical detail')
    }
    return <h1>Normal mode</h1>
  }
  render(
    <main tabIndex={-1}>
      <CrashBoundary>
        <Mode />
      </CrashBoundary>
    </main>,
  )

  expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong.')
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Something went wrong.')
  expect(screen.queryByText(/secret technical detail/)).not.toBeInTheDocument()

  isBroken = false
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }))

  expect(screen.getByRole('heading', { name: 'Normal mode' })).toBeInTheDocument()
  expect(screen.getByRole('main')).toHaveFocus()
})

it('says what "Try again" will lose, and does that before bringing the content back', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  let isBroken = true
  function Mode() {
    if (isBroken) {
      throw new Error('broken')
    }
    return <h1>Normal mode</h1>
  }
  const startOver = vi.fn(() => {
    isBroken = false
  })
  render(
    <CrashBoundary warning="Trying again starts Normal mode afresh." onTryAgain={startOver}>
      <Mode />
    </CrashBoundary>,
  )

  expect(screen.getByRole('alert')).toHaveTextContent('Trying again starts Normal mode afresh.')

  await userEvent.click(screen.getByRole('button', { name: 'Try again' }))

  expect(startOver).toHaveBeenCalledOnce()
  expect(screen.getByRole('heading', { name: 'Normal mode' })).toBeInTheDocument()
})

it('reports when its message appears and goes', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  let isBroken = false
  function Mode() {
    if (isBroken) {
      throw new Error('broken')
    }
    return <h1>Normal mode</h1>
  }
  const reportCrash = vi.fn()
  const { rerender, unmount } = render(
    <CrashBoundary onCrashChange={reportCrash}>
      <Mode />
    </CrashBoundary>,
  )
  expect(reportCrash).toHaveBeenLastCalledWith(false)

  isBroken = true
  rerender(
    <CrashBoundary onCrashChange={reportCrash}>
      <Mode />
    </CrashBoundary>,
  )
  expect(reportCrash).toHaveBeenLastCalledWith(true)

  isBroken = false
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
  expect(reportCrash).toHaveBeenLastCalledWith(false)

  isBroken = true
  rerender(
    <CrashBoundary onCrashChange={reportCrash}>
      <Mode />
    </CrashBoundary>,
  )
  unmount()
  expect(reportCrash).toHaveBeenLastCalledWith(false)
})
