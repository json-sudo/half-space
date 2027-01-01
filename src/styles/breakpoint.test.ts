import { afterEach, expect, it, vi } from 'vitest'
import { isDesktopWidth } from './breakpoint'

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
