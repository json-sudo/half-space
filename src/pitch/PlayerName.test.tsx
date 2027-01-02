import { act, render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Pitch } from './Pitch'
import type { PitchPlayer } from './Player'
import { placeNames } from './placeNames'
import { PLAYER_SHARE_OF_PITCH_WIDTH } from './shapeSizes'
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
const longName = 'Alexander Oxlade-Chamberlain'

function renderPitch(...players: PitchPlayer[]) {
  return render(<Pitch {...makePitchProps({ players, ball: centreBall })} />).container
}

function measureLinesBy(measureLine: (line: string) => number): void {
  Object.defineProperty(SVGElement.prototype, 'getComputedTextLength', {
    configurable: true,
    value(this: SVGElement) {
      return measureLine(this.textContent ?? '')
    },
  })
}

function measureNamesAs(width: number): void {
  measureLinesBy(() => width)
}

function holdBackFonts(): () => void {
  let finishLoading: (() => void) | undefined
  const ready = new Promise<void>((resolve) => {
    finishLoading = resolve
  })
  Object.defineProperty(document.fonts, 'ready', { configurable: true, value: ready })

  return () => finishLoading?.()
}

function expectedStyle(player: PitchPlayer, width: number) {
  const spotFor = (playerShare: number) =>
    placeNames({ players: [player], names: [{ id: player.id, width }], ball: null, playerShare }).get(player.id)
  const onMobile = spotFor(PLAYER_SHARE_OF_PITCH_WIDTH.mobile)
  const onDesktop = spotFor(PLAYER_SHARE_OF_PITCH_WIDTH.desktop)

  return {
    '--mobile-name-x': `${onMobile?.x}px`,
    '--mobile-name-y': `${onMobile?.y}px`,
    '--desktop-name-x': `${onDesktop?.x}px`,
    '--desktop-name-y': `${onDesktop?.y}px`,
  }
}

const below = { '--mobile-name-x': '0px', '--mobile-name-y': '93px', '--desktop-name-x': '0px', '--desktop-name-y': '93px' }
const above = { '--mobile-name-x': '0px', '--mobile-name-y': '-66px', '--desktop-name-x': '0px', '--desktop-name-y': '-66px' }

// 3.4 metres down the pitch from Saka, where a name under Saka would be
const underSaka: PitchPlayer = { ...saka, id: 'under', name: null, coordinates: { x: 50, y: 46.75 } }

function nameOf(pitch: Element, playerId: string): Element {
  return findPart(pitch, `[data-player-name="${playerId}"] text`)
}

describe('a named player', () => {
  it('has an empty shape, with the name under it', () => {
    const pitch = renderPitch(saka)

    expect(pitch.querySelector('[data-player="saka"] text')).not.toBeInTheDocument()
    expect(findPart(pitch, '[data-player-name="saka"] text')).toHaveTextContent('Saka')
  })

  it('has a name of 15 characters in full, on one line', () => {
    const pitch = renderPitch({ ...saka, name: 'Kevin de Bruyne' })

    expect(nameOf(pitch, 'saka').textContent).toBe('Kevin de Bruyne')
    expect(nameOf(pitch, 'saka').children).toHaveLength(0)
  })

  it('has a longer name cut at 15 characters', () => {
    const pitch = renderPitch({ ...saka, name: longName })

    expect(nameOf(pitch, 'saka').textContent).toBe('Alexander Oxlad…')
  })

  it('has the full name in the title of both the shape and the name, for hover and screen readers', () => {
    const pitch = renderPitch({ ...saka, name: longName })

    expect(findPart(pitch, '[data-player="saka"] title').textContent).toBe(longName)
    expect(findPart(pitch, '[data-player-name="saka"] title').textContent).toBe(longName)
  })

  it('keeps the shortened name from screen readers', () => {
    const pitch = renderPitch({ ...saka, name: longName })

    expect(findPart(pitch, '[data-player-name="saka"]')).toHaveAttribute('aria-hidden', 'true')
  })

  it('has every player drawn over every name, and the ball over both', () => {
    const pitch = renderPitch(saka, { ...saka, id: 'rice', name: 'Rice' })

    const drawn = [...pitch.querySelectorAll('[data-player], [data-player-name], [data-testid="ball"]')].map(
      (part) => part.getAttribute('data-player') ?? part.getAttribute('data-player-name') ?? 'ball',
    )

    expect(drawn).toEqual(['rice', 'saka', 'rice', 'saka', 'ball'])
    expect(
      [...pitch.querySelectorAll('[data-player], [data-player-name]')].map((part) => (part.hasAttribute('data-player') ? 'player' : 'name')),
    ).toEqual(['name', 'name', 'player', 'player'])
  })

  it('has the name at the same spot as the shape', () => {
    const pitch = renderPitch(saka)

    expect(findPart(pitch, '[data-player-name="saka"]')).toHaveStyle({ transform: 'translate(34px, 52.5px)' })
  })

  it('has the name kept on the grass, for each size of player', () => {
    measureNamesAs(300)
    const inTheCorner = { ...saka, coordinates: { x: 0, y: 0 } }

    const pitch = renderPitch(inTheCorner)

    expect(findPart(pitch, '[data-player-name="saka"] text')).toHaveStyle(expectedStyle(inTheCorner, 300))
  })

  it('has the name measured again when it changes', () => {
    measureNamesAs(100)
    const onTheLine = { ...saka, coordinates: { x: 0, y: 50 } }
    const { container, rerender } = render(<Pitch {...makePitchProps({ players: [onTheLine] })} />)

    measureNamesAs(300)
    rerender(<Pitch {...makePitchProps({ players: [{ ...onTheLine, name: 'Bukayo Saka' }] })} />)

    expect(findPart(container, '[data-player-name="saka"] text')).toHaveStyle(expectedStyle(onTheLine, 300))
  })

  it('has the name measured again once its font has arrived', async () => {
    const finishLoading = holdBackFonts()
    measureNamesAs(100)
    const onTheLine = { ...saka, coordinates: { x: 0, y: 50 } }
    const pitch = renderPitch(onTheLine)

    measureNamesAs(300)
    await act(async () => finishLoading())

    expect(findPart(pitch, '[data-player-name="saka"] text')).toHaveStyle(expectedStyle(onTheLine, 300))
  })

  it('moves off a player it would cover', () => {
    const pitch = renderPitch(saka, underSaka)

    expect(nameOf(pitch, 'saka')).toHaveStyle(above)
  })

  it('moves off the ball', () => {
    const underTheName = { ...centreBall, coordinates: underSaka.coordinates }

    const { container } = render(<Pitch {...makePitchProps({ players: [saka], ball: underTheName })} />)

    expect(nameOf(container, 'saka')).toHaveStyle(above)
  })

  it('gives way to a name that comes earlier in the visiting order', () => {
    measureNamesAs(200)
    const rice = { ...saka, id: 'rice', name: 'Rice', coordinates: { x: 59, y: 50 } }

    const { container } = render(<Pitch {...makePitchProps({ players: [saka, rice], visitingOrder: ['saka', 'rice'] })} />)

    expect(nameOf(container, 'saka')).toHaveStyle(below)
    expect(nameOf(container, 'rice')).toHaveStyle(above)
  })

  it('goes back once the player in the way has gone', () => {
    const { container, rerender } = render(<Pitch {...makePitchProps({ players: [saka, underSaka] })} />)

    rerender(<Pitch {...makePitchProps({ players: [saka] })} />)

    expect(nameOf(container, 'saka')).toHaveStyle(below)
  })

  it('stays where it was while its player fades out', () => {
    const { container, rerender } = render(<Pitch {...makePitchProps({ players: [saka, underSaka] })} />)

    rerender(<Pitch {...makePitchProps({ players: [] })} />)

    expect(nameOf(container, 'saka')).toHaveStyle(above)
  })
})

describe('a player with no name', () => {
  it('has no name or title', () => {
    const pitch = renderPitch({ ...saka, name: null })

    expect(pitch.querySelector('[data-player-name]')).not.toBeInTheDocument()
    expect(pitch.querySelector('title')).not.toBeInTheDocument()
  })
})
