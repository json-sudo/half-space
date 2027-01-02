import { act, render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Pitch } from './Pitch'
import type { PitchPlayer } from './Player'
import { placeName } from './placeName'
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

function expectedStyle({ coordinates }: PitchPlayer, width: number, { lineCount = 1 } = {}) {
  const onMobile = placeName({ coordinates, width, lineCount, playerShare: PLAYER_SHARE_OF_PITCH_WIDTH.mobile })
  const onDesktop = placeName({ coordinates, width, lineCount, playerShare: PLAYER_SHARE_OF_PITCH_WIDTH.desktop })

  return {
    '--mobile-name-x': `${onMobile.x}px`,
    '--mobile-name-y': `${onMobile.y}px`,
    '--desktop-name-x': `${onDesktop.x}px`,
    '--desktop-name-y': `${onDesktop.y}px`,
  }
}

describe('a named player', () => {
  it('has an empty shape, with the name under it', () => {
    const pitch = renderPitch(saka)

    expect(pitch.querySelector('[data-player="saka"] text')).not.toBeInTheDocument()
    expect(findPart(pitch, '[data-player-name="saka"] text')).toHaveTextContent('Saka')
  })

  it('has a long name on two lines', () => {
    const pitch = renderPitch({ ...saka, name: 'Kevin de Bruyne' })

    const lines = [...pitch.querySelectorAll('[data-player-name="saka"] tspan')].map((line) => line.textContent)

    expect(lines).toEqual(['Kevin de', 'Bruyne'])
  })

  it('has the full name in the title of both the shape and the name, for hover and screen readers', () => {
    const pitch = renderPitch({ ...saka, name: longName })

    expect(findPart(pitch, '[data-player="saka"] title').textContent).toBe(longName)
    expect(findPart(pitch, '[data-player-name="saka"] title').textContent).toBe(longName)
  })

  it('keeps the shortened lines from screen readers', () => {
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

  it('has the name placed by its widest line', () => {
    measureLinesBy((line) => line.length * 40)
    const onTheLine = { ...saka, name: 'Kevin de Bruyne', coordinates: { x: 0, y: 50 } }

    const pitch = renderPitch(onTheLine)

    expect(findPart(pitch, '[data-player-name="saka"] text')).toHaveStyle(expectedStyle(onTheLine, 'Kevin de'.length * 40, { lineCount: 2 }))
  })
})

describe('a player with no name', () => {
  it('has no name or title', () => {
    const pitch = renderPitch({ ...saka, name: null })

    expect(pitch.querySelector('[data-player-name]')).not.toBeInTheDocument()
    expect(pitch.querySelector('title')).not.toBeInTheDocument()
  })
})
