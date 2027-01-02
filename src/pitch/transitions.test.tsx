import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { PitchCoordinates } from '../formations/startingCoordinates'
import styles from './transition.module.scss'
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
  coordinates: { x: 85, y: 70 },
  zone: { strip: 'right', third: 'final' },
}
const rice: PitchPlayer = { ...saka, id: 'rice', label: 'DM', name: null, coordinates: { x: 50, y: 30 } }
const centreSpot = { x: 50, y: 50 }
const moved = { x: 20, y: 40 }

const transition = String(styles['transition'])

function drawPitch(players: PitchPlayer[], ballCoordinates: PitchCoordinates) {
  return <Pitch {...makePitchProps({ players, ball: { ...centreBall, coordinates: ballCoordinates } })} />
}

function renderPitch(...players: PitchPlayer[]) {
  const { container, rerender } = render(drawPitch(players, centreSpot))
  const change = (nextPlayers: PitchPlayer[], coordinates = centreSpot) => rerender(drawPitch(nextPlayers, coordinates))

  return { container, change }
}

function wait(milliseconds: number): void {
  act(() => {
    vi.advanceTimersByTime(milliseconds)
  })
}

function listDrawn(container: Element) {
  return [...container.querySelectorAll('[data-player], [data-raised-copy], [data-player-name]')]
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('a change made by the app', () => {
  it('has a transition of 0.75 seconds', () => {
    renderPitch(saka)

    expect(screen.getByRole('group', { name: /^Pitch/ }).style.getPropertyValue('--transition-duration')).toBe('750ms')
  })

  it('has the transition on players, their copies, their names and the ball', () => {
    const { container } = renderPitch(saka)

    expect(findPart(container, '[data-player="saka"]')).toHaveClass(transition)
    expect(findPart(container, '[data-raised-copy="saka"]')).toHaveClass(transition)
    expect(findPart(container, '[data-player-name="saka"]')).toHaveClass(transition)
    expect(findPart(container, '[data-player-name="saka"] text')).toHaveClass(transition)
    expect(screen.getByTestId('ball')).toHaveClass(transition)
  })

  it('moves what is already drawn, so it starts from where it is', () => {
    const { container, change } = renderPitch(saka)
    const before = [...listDrawn(container), screen.getByTestId('ball')]

    change([{ ...saka, coordinates: moved }], moved)
    const after = [...listDrawn(container), screen.getByTestId('ball')]

    expect(after).toHaveLength(before.length)
    after.forEach((part, partIndex) => expect(part).toBe(before[partIndex]))
  })

  it('never reorders players in the drawing when the list changes order, which would stop them moving', () => {
    const { container, change } = renderPitch(saka, rice)
    const before = listDrawn(container)

    change([rice, saka])

    listDrawn(container).forEach((part, partIndex) => expect(part).toBe(before[partIndex]))
  })
})

describe('a name', () => {
  it('slides to its new place when its player moves, as the same element', () => {
    const { container, change } = renderPitch(saka)
    const before = findPart(container, '[data-player-name="saka"] text')

    change([{ ...saka, coordinates: moved }])

    expect(findPart(container, '[data-player-name="saka"] text')).toBe(before)
  })

  it('is drawn afresh when it changes, so it does not slide into place', () => {
    const { container, change } = renderPitch(saka)
    const before = findPart(container, '[data-player-name="saka"] text')

    change([{ ...saka, name: 'Bukayo Saka' }])

    expect(findPart(container, '[data-player-name="saka"] text')).not.toBe(before)
  })
})

describe('players coming on and going off', () => {
  it('do not fade when the pitch is first drawn', () => {
    const { container } = renderPitch(saka, rice)

    listDrawn(container).forEach((part) => expect(part).not.toHaveAttribute('data-presence'))
  })

  it('fades a player in when they come on, name and all', () => {
    const { container, change } = renderPitch(rice)

    change([rice, saka])

    expect(findPart(container, '[data-player="saka"]')).toHaveAttribute('data-presence', 'arriving')
    expect(findPart(container, '[data-player-name="saka"]')).toHaveAttribute('data-presence', 'arriving')
    expect(findPart(container, '[data-player="rice"]')).not.toHaveAttribute('data-presence')
  })

  it('keeps a player who goes off drawn until they have faded, name and all', () => {
    const { container, change } = renderPitch(saka, rice)
    const before = findPart(container, '[data-player="saka"]')

    change([rice])
    wait(749)

    expect(findPart(container, '[data-player="saka"]')).toBe(before)
    expect(before).toHaveAttribute('data-presence', 'leaving')
    expect(before).toHaveAttribute('aria-hidden', 'true')
    expect(findPart(container, '[data-player-name="saka"]')).toHaveAttribute('data-presence', 'leaving')

    wait(1)

    expect(container.querySelector('[data-player="saka"]')).not.toBeInTheDocument()
    expect(container.querySelector('[data-player-name="saka"]')).not.toBeInTheDocument()
  })

  it('keeps a player who comes back while fading', () => {
    const { container, change } = renderPitch(saka)
    const before = findPart(container, '[data-player="saka"]')

    change([])
    wait(400)
    change([saka])
    wait(1000)

    expect(findPart(container, '[data-player="saka"]')).toBe(before)
    expect(before).not.toHaveAttribute('data-presence')
    expect(before).not.toHaveAttribute('aria-hidden')
  })

  it('gives each player their own time to fade', () => {
    const { container, change } = renderPitch(saka, rice)

    change([rice])
    wait(500)
    change([])
    wait(250)

    expect(container.querySelector('[data-player="saka"]')).not.toBeInTheDocument()
    expect(container.querySelector('[data-player="rice"]')).toBeInTheDocument()

    wait(500)

    expect(container.querySelector('[data-player="rice"]')).not.toBeInTheDocument()
  })
})
