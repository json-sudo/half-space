import { renderHook } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { resizeWindowTo } from '../testResizeWindow'
import { isDesktopWidth, useIsDesktopWidth } from './breakpoint'

afterEach(() => {
  vi.unstubAllGlobals()
})

it.each([
  [390, false],
  [1199, false],
  [1200, true],
  [1440, true],
])('says whether a window %ipx wide gets the desktop design', (width, isDesktop) => {
  vi.stubGlobal('innerWidth', width)

  expect(isDesktopWidth()).toBe(isDesktop)
})

it('follows the window as its width changes', () => {
  vi.stubGlobal('innerWidth', 1199)
  const { result } = renderHook(() => useIsDesktopWidth())
  expect(result.current).toBe(false)

  resizeWindowTo(1200)
  expect(result.current).toBe(true)

  resizeWindowTo(390)
  expect(result.current).toBe(false)
})
