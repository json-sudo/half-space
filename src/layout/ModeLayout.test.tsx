import { render } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { resizeWindowTo } from '../testResizeWindow'
import { ModeLayout } from './ModeLayout'

function openAt(windowWidth: number, { panel = null, panelSide = 'left' }: { panel?: ReactNode; panelSide?: 'left' | 'right' } = {}) {
  vi.stubGlobal('innerWidth', windowWidth)
  return render(
    <ModeLayout left={<p>Left column</p>} right={<p>Right column</p>} panel={panel} panelSide={panelSide}>
      <p>Pitch</p>
    </ModeLayout>,
  )
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('ModeLayout', () => {
  it('has the pitch between the two columns on desktop', () => {
    const { container } = openAt(1200)

    expect(container).toHaveTextContent(/^Left columnPitchRight column$/)
  })

  it('has only the pitch on mobile', () => {
    const { container } = openAt(1199)

    expect(container).toHaveTextContent(/^Pitch$/)
  })

  it.each([
    { panelSide: 'left' as const, order: /^PanelLeft columnPitchRight column$/ },
    { panelSide: 'right' as const, order: /^Left columnPitchPanelRight column$/ },
  ])('has the panel at the top of the $panelSide column on desktop', ({ panelSide, order }) => {
    const { container } = openAt(1200, { panel: <p>Panel</p>, panelSide })

    expect(container).toHaveTextContent(order)
  })

  it('has the panel under the pitch on mobile', () => {
    const { container } = openAt(1199, { panel: <p>Panel</p> })

    expect(container).toHaveTextContent(/^PitchPanel$/)
  })

  it('keeps the same pitch when the window crosses the desktop width', () => {
    const { getByText } = openAt(1199)
    const pitch = getByText('Pitch')

    resizeWindowTo(1200)

    expect(getByText('Pitch')).toBe(pitch)
  })
})
