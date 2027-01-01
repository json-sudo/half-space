import { expect, it } from 'vitest'

it('has a matchMedia stand-in that fails on any query it cannot really answer', () => {
  expect(() => window.matchMedia('(prefers-reduced-motion: reduce)')).toThrow('only answers min-width queries')
})
