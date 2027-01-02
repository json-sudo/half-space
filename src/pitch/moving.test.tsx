import { act, render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { PitchCoordinates } from '../formations/startingCoordinates'
import { BALL_ID } from './Ball'
import type { Move } from './moveReducer'
import { Pitch } from './Pitch'
import type { PitchPlayer } from './Player'
import { centreBall, findPart, makePitchProps } from './testHelpers'

const saka: PitchPlayer = {
  id: 'saka',
  team: 'myTeam',
  isGoalkeeper: false,
  label: 'RW',
  name: 'Saka',
  spokenPosition: 'right winger',
  coordinates: { x: 50, y: 50 },
  zone: { strip: 'centre', third: 'middle' },
}
const farAway = { x: 20, y: 20 }
// 3.4 metres down the pitch from Saka, where a name under Saka would be
const underSaka = { x: 50, y: 46.75 }
const rice: PitchPlayer = { ...saka, id: 'rice', label: 'DM', name: null, coordinates: farAway }

const below = { '--mobile-name-x': '0px', '--mobile-name-y': '93px' }
const above = { '--mobile-name-x': '0px', '--mobile-name-y': '-66px' }

type Overrides = Parameters<typeof makePitchProps>[0]

function movingTo(id: string, to: PitchCoordinates, from = farAway, way: Move['way'] = 'drag'): Move {
  return { id, way, from, to }
}

function renderPitch(overrides: Overrides) {
  const props = makePitchProps({ players: [saka, rice], ball: { ...centreBall, coordinates: { x: 80, y: 80 } }, ...overrides })
  const view = render(<Pitch {...props} />)
  const change = (next: Overrides) => view.rerender(<Pitch {...props} {...next} />)

  return { container: view.container, change }
}

function listRaised(container: Element): string[] {
  return [...container.querySelectorAll('[data-raised-copy][data-raised]')].map((copy) => copy.getAttribute('data-raised-copy') ?? '')
}

function findButton(container: Element, id: string): SVGElement {
  const button = container.querySelector<SVGElement>(`[data-player="${id}"]`)
  if (!button) {
    throw new Error(`No player with the id ${id}`)
  }
  return button
}

function listWithNoTransition(container: Element): Element[] {
  return [...container.querySelectorAll('[data-moving]')]
}

describe('what is moving', () => {
  it('has no transition on the player, their copy or their name', () => {
    const { container } = renderPitch({ move: movingTo('saka', saka.coordinates) })

    expect(listWithNoTransition(container)).toEqual([
      findPart(container, '[data-player-name="saka"]'),
      findPart(container, '[data-player-name="saka"] text'),
      findPart(container, '[data-player="saka"]'),
      findPart(container, '[data-raised-copy="saka"]'),
    ])
  })

  it('has no transition on the ball', () => {
    const { container } = renderPitch({ move: movingTo(BALL_ID, { x: 80, y: 80 }) })

    expect(listWithNoTransition(container)).toEqual([findPart(container, '[data-testid="ball"]')])
  })

  it('has its transition back once the move is over, so a cancelled one glides', () => {
    const { container, change } = renderPitch({ move: movingTo('saka', saka.coordinates) })

    change({ move: null })

    expect(listWithNoTransition(container)).toEqual([])
  })
})

describe('the player drawn on top', () => {
  it('is the one being moved', () => {
    const { container } = renderPitch({ move: movingTo('saka', saka.coordinates), selectedId: 'rice', lastMovedId: 'rice' })

    expect(listRaised(container)).toEqual(['saka'])
  })

  it('is then the one just moved, ahead of the selected one', () => {
    const { container } = renderPitch({ selectedId: 'rice', lastMovedId: 'saka' })

    expect(listRaised(container)).toEqual(['saka'])
  })

  it('keeps its yellow rim on a selected player who is not on top', () => {
    const { container } = renderPitch({ selectedId: 'rice', lastMovedId: 'saka' })

    expect(findPart(container, '[data-player="rice"] [data-rim="selected"]')).toBeInTheDocument()
    expect(container.querySelectorAll('[data-rim="selected"]')).toHaveLength(1)
  })

  it('has no yellow rim when it is only on top for having moved', () => {
    const { container } = renderPitch({ lastMovedId: 'saka' })

    expect(container.querySelectorAll('[data-rim="selected"]')).toHaveLength(0)
  })

  it('is the selected one when the one just moved has left the pitch', () => {
    const { container } = renderPitch({ selectedId: 'rice', lastMovedId: 'gone' })

    expect(listRaised(container)).toEqual(['rice'])
  })

  it('does not change while the ball moves', () => {
    const { container } = renderPitch({ move: movingTo(BALL_ID, { x: 80, y: 80 }), lastMovedId: 'saka' })

    expect(listRaised(container)).toEqual(['saka'])
  })
})

describe('names during a move', () => {
  it('do not get out of the way of a player until the move finishes', () => {
    const riceUnderSaka = { ...rice, coordinates: underSaka }
    const { container, change } = renderPitch({ players: [saka, riceUnderSaka], move: movingTo('rice', underSaka) })
    const name = () => findPart(container, '[data-name-text="saka"]')

    expect(name()).toHaveStyle(below)
    change({ move: null })
    expect(name()).toHaveStyle(above)
  })

  it('do not get out of the way of the ball until the move finishes', () => {
    const ball = { ...centreBall, coordinates: underSaka }
    const { container, change } = renderPitch({ ball, move: movingTo(BALL_ID, underSaka) })
    const name = () => findPart(container, '[data-name-text="saka"]')

    expect(name()).toHaveStyle(below)
    change({ move: null })
    expect(name()).toHaveStyle(above)
  })

  it('travel with the player being moved', () => {
    const moved = { ...saka, coordinates: { x: 80, y: 60 } }
    const blocker = { ...rice, coordinates: underSaka }

    const { container } = renderPitch({ players: [moved, blocker], move: movingTo('saka', moved.coordinates, saka.coordinates) })

    expect(findPart(container, '[data-name-text="saka"]')).toHaveStyle(above)
  })
})

describe('a player picked up with Space or the Move button', () => {
  it.each(['keyboard', 'moveButton'] as const)('has four arrows and a shadow with %s', (way) => {
    const { container } = renderPitch({ move: movingTo('saka', saka.coordinates, farAway, way) })
    const copy = findPart(container, '[data-raised-copy="saka"]')

    expect(copy.querySelector('[data-held-arrows]')).toBeInTheDocument()
    expect(copy.querySelector('[data-held-shadow]')).toBeInTheDocument()
    expect(container.querySelectorAll('[data-held-arrows]')).toHaveLength(1)
  })

  it.each(['keyboard', 'moveButton'] as const)('has four arrows and a shadow when it is the ball, with %s', (way) => {
    const { container } = renderPitch({ move: movingTo(BALL_ID, farAway, farAway, way) })
    const ball = findPart(container, '[data-testid="ball"]')

    expect(ball.querySelector('[data-held-arrows]')).toBeInTheDocument()
    expect(ball.querySelector('[data-held-shadow]')).toBeInTheDocument()
    expect(container.querySelectorAll('[data-held-arrows]')).toHaveLength(1)
  })

  it('has its name stand clear of the arrows, until dropped', () => {
    const { container, change } = renderPitch({ move: movingTo('saka', saka.coordinates, saka.coordinates, 'keyboard') })
    const name = () => findPart(container, '[data-name-text="saka"]')

    expect(name()).toHaveStyle({ '--mobile-name-y': '132px' })
    change({ move: null })
    expect(name()).toHaveStyle(below)
  })

  it('has neither while dragged', () => {
    const { container } = renderPitch({ move: movingTo('saka', saka.coordinates) })

    expect(container.querySelector('[data-held-arrows], [data-held-shadow]')).not.toBeInTheDocument()
  })
})

describe('a player reached by keyboard', () => {
  it('is drawn on top, ahead of the one just moved, with their ring', () => {
    const { container } = renderPitch({ lastMovedId: 'saka', selectedId: 'saka', visitingOrder: ['rice', 'saka'] })

    act(() => findButton(container, 'rice').focus())

    expect(listRaised(container)).toEqual(['rice'])
    expect(findPart(container, '[data-raised-copy="rice"]')).toHaveAttribute('data-keyboard-reached')
    expect(container.querySelector('[data-raised-copy="rice"] [data-ring="focus"]')).toBeInTheDocument()
  })

  it('has their ring on the copy on top only, until the keyboard leaves them', () => {
    const { container } = renderPitch({ visitingOrder: ['rice', 'saka'] })
    const countRings = (part: string) => container.querySelectorAll(`${part} [data-ring="focus"]`).length

    act(() => findButton(container, 'rice').focus())
    expect(countRings('[data-player="rice"]')).toBe(0)
    expect(countRings('[data-raised-copy="rice"]')).toBe(1)

    act(() => findButton(container, 'rice').blur())
    expect(countRings('[data-player="rice"]')).toBe(1)
    expect(countRings('[data-raised-copy="rice"]')).toBe(0)
  })

  it('is no longer on top once the keyboard leaves them', () => {
    const { container } = renderPitch({ lastMovedId: 'saka', visitingOrder: ['rice', 'saka'] })
    act(() => findButton(container, 'rice').focus())

    act(() => findButton(container, 'rice').blur())

    expect(listRaised(container)).toEqual(['saka'])
    expect(container.querySelector('[data-keyboard-reached]')).not.toBeInTheDocument()
  })
})
