import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

afterEach(cleanup)

Object.defineProperty(document, 'fonts', { value: { ready: Promise.resolve() } })
Object.defineProperty(SVGElement.prototype, 'getComputedTextLength', { configurable: true, value: () => 0 })
