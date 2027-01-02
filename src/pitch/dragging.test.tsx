import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { PitchCoordinates } from '../formations/startingCoordinates'
import { BALL_ID } from './Ball'
import { Pitch } from './Pitch'
import type { PitchPlayer } from './Player'
import { centreBall, findPart, makePitchProps } from './testHelpers'
import { layOutPitch, offsetBy, pointOnScreen, type ScreenPoint } from './testLayout'

const saka: PitchPlayer = {
  id: 'saka',
  team: 'myTeam',
  isGoalkeeper: false,
  label: 'RW',
  name: 'Saka',
  spokenPosition: 'right winger',
  coordinates: { x: 60, y: 60 },
  zone: { strip: 'rightHalfSpace', third: 'middle' },
}
const rice: PitchPlayer = { ...saka, id: 'rice', team: 'opponent', label: 'DM', name: null, coordinates: { x: 20, y: 20 } }
const ball = { ...centreBall, coordinates: { x: 80, y: 80 } }

const TARGET = { x: 30, y: 40 }
const onSaka = pointOnScreen(saka.coordinates)
const onGrass = pointOnScreen({ x: 50, y: 10 })
const FINGER = { pointerId: 1, isPrimary: true, button: 0, pointerType: 'mouse' }

let restoreLayout = () => {}

beforeEach(() => {
  restoreLayout = layOutPitch()
})

afterEach(() => {
  restoreLayout()
})

type Overrides = Parameters<typeof makePitchProps>[0]

function renderPitch(overrides: Overrides = {}) {
  const moves = { start: vi.fn(), moveTo: vi.fn(), moveBy: vi.fn(), finish: vi.fn(), cancel: vi.fn() }
  const onSelect = vi.fn()
  const onVisit = vi.fn()
  const props = makePitchProps({ players: [saka, rice], ball, visitingOrder: ['saka', 'rice'], moves, onSelect, onVisit, ...overrides })
  const view = render(<Pitch {...props} />)
  const change = (next: Overrides) => view.rerender(<Pitch {...props} {...next} />)

  return { ...view, moves, onSelect, onVisit, change }
}

const pitch = () => screen.getByRole('group', { name: /^Pitch/ })
const sakaButton = () => screen.getByRole('button', { name: /^Saka/ })
const grass = () => findPart(pitch(), '[data-pitch-surface]')

function press(at: ScreenPoint, element: Element = sakaButton(), pointer = FINGER) {
  fireEvent.pointerDown(element, { ...pointer, ...at })
}

function movePointer(at: ScreenPoint, pointer = FINGER) {
  fireEvent.pointerMove(pitch(), { ...pointer, ...at })
}

function release(at: ScreenPoint) {
  fireEvent.pointerUp(pitch(), { ...FINGER, ...at })
  fireEvent.click(pitch(), { detail: 1, ...at })
}

function drag(from: ScreenPoint, to: ScreenPoint, element?: Element) {
  press(from, element)
  movePointer(to)
  release(to)
}

function closeTo({ x, y }: PitchCoordinates) {
  return { x: expect.closeTo(x, 6), y: expect.closeTo(y, 6) }
}

describe('a drag', () => {
  it('moves the player with the pointer, and finishes where it is let go', () => {
    const { moves } = renderPitch()

    press(onSaka)
    movePointer(pointOnScreen({ x: 45, y: 50 }))
    movePointer(pointOnScreen(TARGET))
    release(pointOnScreen(TARGET))

    expect(moves.start).toHaveBeenCalledExactlyOnceWith('saka', 'drag')
    expect(moves.moveTo).toHaveBeenLastCalledWith(closeTo(TARGET))
    expect(moves.finish).toHaveBeenCalledOnce()
    expect(moves.cancel).not.toHaveBeenCalled()
  })

  it('keeps the player their distance from the pointer', () => {
    const { moves } = renderPitch()

    drag(offsetBy(onSaka, 8, -6), offsetBy(pointOnScreen(TARGET), 8, -6))

    expect(moves.moveTo).toHaveBeenLastCalledWith(closeTo(TARGET))
  })

  it('goes to where the pointer is let go, even with no move on the way', () => {
    const { moves } = renderPitch()

    press(onSaka)
    movePointer(offsetBy(onSaka, 10, 0))
    release(pointOnScreen(TARGET))

    expect(moves.moveTo).toHaveBeenLastCalledWith(closeTo(TARGET))
  })

  it.each([
    { movement: 4, starts: 0, selects: 1 },
    { movement: 5, starts: 1, selects: 0 },
  ])('after $movement pixels has started $starts times, and selected $selects times', ({ movement, starts, selects }) => {
    const { moves, onSelect } = renderPitch()

    drag(onSaka, offsetBy(onSaka, movement, 0))

    expect(moves.start).toHaveBeenCalledTimes(starts)
    expect(onSelect).toHaveBeenCalledTimes(selects)
  })

  it('moves the ball', () => {
    const { moves } = renderPitch()

    drag(pointOnScreen(ball.coordinates), pointOnScreen(TARGET), screen.getByTestId('ball'))

    expect(moves.start).toHaveBeenCalledExactlyOnceWith(BALL_ID, 'drag')
    expect(moves.moveTo).toHaveBeenLastCalledWith(closeTo(TARGET))
  })

  it('picks the player from a press on the grass beside them', () => {
    const { moves } = renderPitch()

    drag(offsetBy(onSaka, 18, 0), offsetBy(pointOnScreen(TARGET), 18, 0), pitch())

    expect(moves.start).toHaveBeenCalledExactlyOnceWith('saka', 'drag')
    expect(moves.moveTo).toHaveBeenLastCalledWith(closeTo(TARGET))
  })

  it('picks the player by their name', () => {
    const { moves, container } = renderPitch()
    const onName = offsetBy(onSaka, -30, 20)

    drag(onName, offsetBy(pointOnScreen(TARGET), -30, 20), findPart(container, '[data-name-text="saka"]'))

    expect(moves.start).toHaveBeenCalledExactlyOnceWith('saka', 'drag')
    expect(moves.moveTo).toHaveBeenLastCalledWith(closeTo(TARGET))
  })

  it('does not pick a player who is leaving the pitch', () => {
    const { moves, change } = renderPitch()
    change({ players: [saka], visitingOrder: ['saka'] })

    drag(pointOnScreen(rice.coordinates), pointOnScreen(TARGET), pitch())

    expect(moves.start).not.toHaveBeenCalled()
  })

  it('does not change who is selected', () => {
    const { onSelect } = renderPitch({ selectedId: 'rice' })

    drag(onSaka, pointOnScreen(TARGET))

    expect(onSelect).not.toHaveBeenCalled()
  })

  it('gives keyboard focus to the player dragged', () => {
    renderPitch()

    press(offsetBy(onSaka, 18, 0), pitch())
    movePointer(pointOnScreen(TARGET))

    expect(sakaButton()).toHaveFocus()
  })

  it.each([
    { selectedId: 'saka', visits: 2 },
    { selectedId: 'rice', visits: 1 },
  ])('keeps the dropped player clear of the panel only when they are the selected one, here $selectedId', ({ selectedId, visits }) => {
    const { onVisit } = renderPitch({ selectedId })

    drag(onSaka, pointOnScreen(TARGET))

    expect(onVisit).toHaveBeenCalledTimes(visits)
  })
})

describe('what does not start a drag', () => {
  it.each([
    { what: 'the right button', pointer: { ...FINGER, button: 2 } },
    { what: 'a second finger', pointer: { ...FINGER, pointerId: 2, isPrimary: false } },
  ])('$what', ({ pointer }) => {
    const { moves } = renderPitch()

    press(onSaka, sakaButton(), pointer)
    movePointer(pointOnScreen(TARGET), pointer)

    expect(moves.start).not.toHaveBeenCalled()
  })

  it('a move already under way', () => {
    const { moves } = renderPitch({ move: { id: 'rice', way: 'drag', from: rice.coordinates, to: rice.coordinates } })

    drag(onSaka, pointOnScreen(TARGET))

    expect(moves.start).not.toHaveBeenCalled()
    expect(moves.moveTo).not.toHaveBeenCalled()
    expect(moves.finish).not.toHaveBeenCalled()
  })

  it('a pitch whose players cannot be moved, where a long press and move is not a tap either', () => {
    const { onSelect } = renderPitch({ moves: undefined })

    drag(onSaka, pointOnScreen(TARGET))
    expect(onSelect).not.toHaveBeenCalled()

    drag(onSaka, onSaka)
    expect(onSelect).toHaveBeenCalledExactlyOnceWith('saka')
  })

  it('the grass, where only a tap deselects', () => {
    const { moves, onSelect } = renderPitch({ selectedId: 'saka' })

    drag(onGrass, offsetBy(onGrass, 40, 0), grass())
    expect(onSelect).not.toHaveBeenCalled()

    drag(onGrass, onGrass, grass())
    expect(onSelect).toHaveBeenCalledExactlyOnceWith(null)
    expect(moves.start).not.toHaveBeenCalled()
  })
})

describe('a drag that does not finish', () => {
  it.each(['pointerCancel', 'lostPointerCapture'] as const)('puts the player back after %s', (interruption) => {
    const { moves, onSelect } = renderPitch()
    press(onSaka)
    movePointer(pointOnScreen(TARGET))

    fireEvent[interruption](pitch(), FINGER)
    release(pointOnScreen(TARGET))

    expect(moves.cancel).toHaveBeenCalledOnce()
    expect(moves.finish).not.toHaveBeenCalled()
    expect(onSelect).not.toHaveBeenCalled()
  })

  it('is cancelled by Escape, which then does nothing else', () => {
    const { moves, onSelect } = renderPitch()
    press(onSaka)
    movePointer(pointOnScreen(TARGET))
    moves.moveTo.mockClear()

    const wasLeftAlone = fireEvent.keyDown(document.body, { key: 'Escape' })
    movePointer(onGrass)
    release(onGrass)

    expect(wasLeftAlone).toBe(false)
    expect(moves.cancel).toHaveBeenCalledOnce()
    expect(moves.moveTo).not.toHaveBeenCalled()
    expect(moves.finish).not.toHaveBeenCalled()
    expect(onSelect).not.toHaveBeenCalled()
  })

  it('leaves Escape alone when nothing is being dragged', () => {
    renderPitch()
    press(onSaka)

    expect(fireEvent.keyDown(document.body, { key: 'Escape' })).toBe(true)
  })

  it('is cancelled by a new press when its release never arrived', () => {
    const { moves } = renderPitch()
    press(onSaka)
    movePointer(pointOnScreen(TARGET))

    press(pointOnScreen(rice.coordinates), pitch())

    expect(moves.cancel).toHaveBeenCalledOnce()
  })
})

describe('around a drag', () => {
  it('saves a name being typed, by leaving its box as a player is pressed', () => {
    renderPitch()
    const box = document.body.appendChild(document.createElement('input'))
    box.focus()

    press(onGrass, pitch())
    expect(box).toHaveFocus()
    release(onGrass)
    box.focus()
    press(onSaka)

    expect(box).not.toHaveFocus()
    box.remove()
  })

  it.each(['touchMove', 'contextMenu'] as const)('stops the browser acting on %s only while a player is held', (eventName) => {
    renderPitch()
    press(onGrass, pitch())
    expect(fireEvent[eventName](pitch())).toBe(true)
    release(onGrass)

    press(onSaka)
    expect(fireEvent[eventName](pitch())).toBe(false)
    release(onSaka)

    expect(fireEvent[eventName](pitch())).toBe(true)
  })

  it('holds the page still when what the finger went down on has been removed', () => {
    renderPitch()
    const touched = findPart(sakaButton(), '[data-outline]')

    press(onSaka, touched)
    fireEvent.touchStart(touched)
    touched.remove()

    expect(fireEvent.touchMove(touched)).toBe(false)
  })

  it('shows a hand over the reach of a player, with the mouse only', () => {
    renderPitch()

    movePointer(offsetBy(onSaka, 18, 0))
    expect(pitch()).toHaveAttribute('data-within-reach')

    movePointer(onGrass)
    expect(pitch()).not.toHaveAttribute('data-within-reach')

    movePointer(onSaka, { ...FINGER, pointerType: 'touch' })
    expect(pitch()).not.toHaveAttribute('data-within-reach')

    movePointer(onSaka)
    fireEvent.pointerLeave(pitch(), FINGER)
    expect(pitch()).not.toHaveAttribute('data-within-reach')
  })

  it('shows a closed hand while dragging', () => {
    renderPitch()
    press(onSaka)
    expect(pitch()).not.toHaveAttribute('data-dragging')

    movePointer(pointOnScreen(TARGET))
    expect(pitch()).toHaveAttribute('data-dragging')

    release(pointOnScreen(TARGET))
    expect(pitch()).not.toHaveAttribute('data-dragging')
  })
})
