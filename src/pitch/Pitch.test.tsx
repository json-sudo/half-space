import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Pitch } from './Pitch'
import type { PitchPlayer } from './Player'
import { centreBall, findPart, makePitchProps } from './testHelpers'

const striker: PitchPlayer = {
  id: 'striker',
  team: 'myTeam',
  isGoalkeeper: false,
  label: 'ST',
  name: null,
  spokenPosition: 'striker',
  coordinates: { x: 50, y: 81 },
  zone: { strip: 'centre', third: 'final' },
}

function renderPitch(players: readonly PitchPlayer[]) {
  return render(<Pitch {...makePitchProps({ players })} />).container
}

function readNumber(element: Element, attribute: string): number {
  return Number(element.getAttribute(attribute))
}

describe('the pitch', () => {
  it('is a group named Pitch, with a strip of grass outside the lines', () => {
    renderPitch([])

    expect(screen.getByRole('group', { name: /^Pitch/ })).toHaveAttribute('viewBox', '-2.5 -2 73 109')
    expect(screen.getByTestId('touchlines')).toHaveAttribute('width', '68')
    expect(screen.getByTestId('touchlines')).toHaveAttribute('height', '105')
  })
})

describe('players', () => {
  it.each([
    { kind: 'my player', team: 'myTeam', isGoalkeeper: false, shape: 'circle', colour: '--my-team' },
    { kind: 'an opponent', team: 'opponent', isGoalkeeper: false, shape: 'rect', colour: '--opponent' },
    { kind: 'my goalkeeper', team: 'myTeam', isGoalkeeper: true, shape: 'circle', colour: '--my-goalkeeper' },
    { kind: 'the opponent goalkeeper', team: 'opponent', isGoalkeeper: true, shape: 'rect', colour: '--opponent-goalkeeper' },
  ] as const)('draws $kind as a $shape in $colour, with the label inside', ({ team, isGoalkeeper, shape, colour }) => {
    const pitch = renderPitch([{ ...striker, team, isGoalkeeper }])

    const label = findPart(pitch, '[data-player="striker"] text')

    expect(findPart(pitch, `[data-player="striker"] ${shape}`)).toHaveAttribute('fill', `var(${colour})`)
    expect(label).toHaveAttribute('fill', `var(${colour}-ink)`)
    expect(label).toHaveTextContent('ST')
  })

  it('draws an opponent square with corners a quarter as round as it is wide, rim included', () => {
    const pitch = renderPitch([{ ...striker, team: 'opponent' }])

    const square = findPart(pitch, '[data-player="striker"] rect')
    const rim = readNumber(square, 'stroke-width')

    expect(readNumber(square, 'width') + rim).toBe(100)
    expect((readNumber(square, 'rx') + rim / 2) / 100).toBe(0.25)
  })

  it('counts the rim as part of the size of a circle', () => {
    const pitch = renderPitch([striker])

    const circle = findPart(pitch, '[data-player="striker"] circle')

    expect(2 * readNumber(circle, 'r') + readNumber(circle, 'stroke-width')).toBe(100)
  })

  it('writes a four letter label smaller than a three letter one', () => {
    const pitch = renderPitch([
      { ...striker, id: 'long', label: 'AMCR' },
      { ...striker, id: 'short', label: 'DCL' },
    ])

    const longSize = readNumber(findPart(pitch, '[data-player="long"] text'), 'font-size')
    const shortSize = readNumber(findPart(pitch, '[data-player="short"] text'), 'font-size')

    expect(longSize).toBeLessThan(shortSize)
  })

  it.each([
    { spot: 'left corner by their own goal', coordinates: { x: 0, y: 0 }, drawnAt: 'translate(0px, 105px)' },
    { spot: 'right corner at the far end', coordinates: { x: 100, y: 100 }, drawnAt: 'translate(68px, 0px)' },
  ])('attacks up the pitch, so the $spot is drawn at $drawnAt', ({ coordinates, drawnAt }) => {
    const pitch = renderPitch([{ ...striker, coordinates }])

    expect(findPart(pitch, '[data-player="striker"]')).toHaveStyle({ transform: drawnAt })
  })
})

describe('the ball', () => {
  it('is drawn on top of the players', () => {
    render(<Pitch {...makePitchProps({ players: [striker], ball: centreBall })} />)

    const ball = screen.getByTestId('ball')

    expect(screen.getByRole('group', { name: /^Pitch/ }).lastElementChild).toBe(ball)
    expect(ball).toHaveStyle({ transform: 'translate(34px, 52.5px)' })
  })

  it('is left out when there is none', () => {
    renderPitch([striker])

    expect(screen.queryByTestId('ball')).not.toBeInTheDocument()
  })
})
