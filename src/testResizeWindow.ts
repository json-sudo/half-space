import { act } from '@testing-library/react'
import { vi } from 'vitest'

export function resizeWindowTo(width: number): void {
  vi.stubGlobal('innerWidth', width)
  act(() => {
    window.dispatchEvent(new Event('resize'))
  })
}
