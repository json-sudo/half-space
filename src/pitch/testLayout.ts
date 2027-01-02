import { vi } from 'vitest'
import type { PitchCoordinates } from '../formations/startingCoordinates'
import { PITCH_LENGTH, PITCH_WIDTH, toMetres } from '../plan/pitchMeasurements'
import { BALL_SHARE_OF_PITCH_WIDTH, PLAYER_SHARE_OF_PITCH_WIDTH, SHAPE_SIZE } from './shapeSizes'

// Small enough for the whole pitch to be clear of the edges that scroll the page
const PIXELS_PER_METRE = 5
const CORNER_ON_SCREEN = { x: 100, y: 100 }

export type ScreenPoint = { clientX: number; clientY: number }

export function pointOnScreen(coordinates: PitchCoordinates): ScreenPoint {
  const { across, along } = toMetres(coordinates)

  return {
    clientX: CORNER_ON_SCREEN.x + across * PIXELS_PER_METRE,
    clientY: CORNER_ON_SCREEN.y + (PITCH_LENGTH - along) * PIXELS_PER_METRE,
  }
}

export function offsetBy({ clientX, clientY }: ScreenPoint, across: number, down: number): ScreenPoint {
  return { clientX: clientX + across, clientY: clientY + down }
}

function findButton(element: Element): HTMLElement | SVGElement | null {
  return element.closest<SVGElement>('[role="button"][data-selects]')
}

function getSize(outline: Element): number {
  const isBall = findButton(outline)?.getAttribute('data-selects') === 'ball'

  return (isBall ? BALL_SHARE_OF_PITCH_WIDTH : PLAYER_SHARE_OF_PITCH_WIDTH.mobile) * PITCH_WIDTH * PIXELS_PER_METRE
}

function measure(element: Element): DOMRect {
  const button = element.matches('[data-outline]') ? findButton(element) : null
  const [across, down] = button?.style.transform.match(/-?[\d.]+(?=px)/g)?.map(Number) ?? []
  const size = button && across !== undefined && down !== undefined ? getSize(element) : 0
  const x = size ? CORNER_ON_SCREEN.x + (across ?? 0) * PIXELS_PER_METRE - size / 2 : 0
  const y = size ? CORNER_ON_SCREEN.y + (down ?? 0) * PIXELS_PER_METRE - size / 2 : 0

  return { x, y, width: size, height: size, top: y, left: x, right: x + size, bottom: y + size, toJSON: () => ({}) }
}

function readScreenMatrix(this: SVGElement) {
  const isOutline = this.matches('[data-outline]')
  const scale = isOutline ? getSize(this) / SHAPE_SIZE : PIXELS_PER_METRE

  return { a: scale, b: 0, c: 0, d: scale, e: CORNER_ON_SCREEN.x, f: CORNER_ON_SCREEN.y }
}

// jsdom lays nothing out, so this stands in for where the browser would draw the pitch
export function layOutPitch(): () => void {
  const measuring = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    return measure(this)
  })
  Object.defineProperty(SVGElement.prototype, 'getScreenCTM', { configurable: true, value: readScreenMatrix })

  return () => {
    measuring.mockRestore()
    Reflect.deleteProperty(SVGElement.prototype, 'getScreenCTM')
  }
}
