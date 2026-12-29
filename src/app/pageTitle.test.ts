import { describe, expect, it } from 'vitest'
import { pageTitle } from './pageTitle'

describe('pageTitle', () => {
  it.each([
    ['normal-mode', 'Normal mode - half-space'],
    ['fm-mode', 'FM mode - half-space'],
    ['not-found', 'Page not found - half-space'],
  ] as const)('names the %s page', (page, title) => {
    expect(pageTitle(page)).toBe(title)
  })
})
