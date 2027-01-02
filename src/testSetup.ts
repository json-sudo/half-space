import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

afterEach(cleanup)

const MIN_WIDTH_QUERY = /^\(min-width: (\d+)px\)$/

function matchMediaByWidth(query: string) {
  const minWidth = MIN_WIDTH_QUERY.exec(query)?.[1]
  if (!minWidth) {
    throw new Error(`The matchMedia stand-in only answers min-width queries, not ${query}`)
  }

  return {
    get matches() {
      return window.innerWidth >= Number(minWidth)
    },
    addEventListener: (_type: 'change', listener: () => void) => window.addEventListener('resize', listener),
    removeEventListener: (_type: 'change', listener: () => void) => window.removeEventListener('resize', listener),
  }
}

Object.defineProperty(window, 'matchMedia', { configurable: true, writable: true, value: matchMediaByWidth })

Object.defineProperty(document, 'fonts', { value: { ready: Promise.resolve() } })
Object.defineProperty(SVGElement.prototype, 'getComputedTextLength', { configurable: true, value: () => 0 })
Object.defineProperty(Element.prototype, 'setPointerCapture', { configurable: true, value: () => undefined })
