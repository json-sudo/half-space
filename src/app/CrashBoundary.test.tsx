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
  expect(screen.queryByText(/secret technical detail/)).not.toBeInTheDocument()

  isBroken = false
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }))

  expect(screen.getByRole('heading', { name: 'Normal mode' })).toBeInTheDocument()
  expect(screen.getByRole('main')).toHaveFocus()
})
