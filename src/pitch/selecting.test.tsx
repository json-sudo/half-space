import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createRef } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Pitch, type PitchHandle } from './Pitch'
import type { PitchPlayer } from './Player'
import { centreBall, findPart, makePitchProps } from './testHelpers'

const saka: PitchPlayer = {
  id: 'saka',
  team: 'myTeam',
  isGoalkeeper: false,
  label: 'RW',
  name: 'Saka',
  spokenPosition: 'right winger',
  coordinates: { x: 85, y: 81 },
  zone: { strip: 'right', third: 'final' },
}
const raya: PitchPlayer = { ...saka, id: 'raya', isGoalkeeper: true, label: 'GK', name: null, spokenPosition: 'goalkeeper' }
const rice: PitchPlayer = { ...saka, id: 'rice', label: 'DM', name: null, spokenPosition: 'defensive midfielder' }

const players = [saka, raya, rice]
const visitingOrder = ['raya', 'rice', 'saka']

type Overrides = Parameters<typeof makePitchProps>[0]

function renderPitch(overrides: Overrides = {}) {
  const onSelect = vi.fn<(id: string | null) => void>()
  const onOpen = vi.fn<(id: string) => void>()
  const onVisit = vi.fn<(player: Element) => void>()
  const ref = createRef<PitchHandle>()
  const props = makePitchProps({ players, ball: centreBall, visitingOrder, onSelect, onOpen, onVisit, ...overrides })
  const view = render(<Pitch ref={ref} {...props} />)
  const change = (next: Overrides) => view.rerender(<Pitch ref={ref} {...props} {...next} />)

  return { container: view.container, change, onSelect, onOpen, onVisit, ref }
}

function playerButton(name: RegExp): HTMLElement {
  return screen.getByRole('button', { name })
}

const goalkeeperButton = () => playerButton(/^Goalkeeper/)
const midfielderButton = () => playerButton(/^Defensive midfielder/)
const sakaButton = () => playerButton(/^Saka/)
const ballButton = () => playerButton(/^Ball/)

function listTabStops(): string[] {
  return screen.getAllByRole('button').flatMap((button) => (button.getAttribute('tabindex') === '0' ? [button.getAttribute('aria-label') ?? ''] : []))
}

function focus(button: HTMLElement): void {
  act(() => button.focus())
}

describe('players and the ball as buttons', () => {
  it('names the pitch by who is attacking', () => {
    renderPitch({ attackingTeam: 'opponent' })

    expect(screen.getByRole('group', { name: 'Pitch, opponent attacking' })).toBeInTheDocument()
  })

  it('has a button for each player and the ball', () => {
    renderPitch()

    expect(sakaButton()).toHaveAccessibleName('Saka, right winger, my team, right, final third')
    expect(midfielderButton()).toHaveAccessibleName('Defensive midfielder, DM, my team, right, final third')
    expect(ballButton()).toHaveAccessibleName('Ball, centre, middle third')
    expect(screen.getAllByRole('button')).toHaveLength(4)
  })

  it('reads only the selected one as pressed', () => {
    renderPitch({ selectedId: 'saka' })

    expect(sakaButton()).toHaveAttribute('aria-pressed', 'true')
    expect(goalkeeperButton()).toHaveAttribute('aria-pressed', 'false')
    expect(ballButton()).toHaveAttribute('aria-pressed', 'false')
  })
})

describe('the keyboard', () => {
  it('has one Tab stop, at the first in the visiting order', () => {
    renderPitch()

    expect(listTabStops()).toEqual([goalkeeperButton().getAttribute('aria-label')])
  })

  it('goes through the visiting order with the ball last, and round again', async () => {
    renderPitch()
    focus(goalkeeperButton())

    for (const expected of [midfielderButton, sakaButton, ballButton, goalkeeperButton]) {
      await userEvent.keyboard('{ArrowRight}')
      expect(expected()).toHaveFocus()
    }
  })

  it('goes to the last and first with End and Home', async () => {
    renderPitch()
    focus(goalkeeperButton())

    await userEvent.keyboard('{End}')
    expect(ballButton()).toHaveFocus()

    await userEvent.keyboard('{Home}')
    expect(goalkeeperButton()).toHaveFocus()
  })

  it('keeps the Tab stop at the player visited last', async () => {
    renderPitch()
    focus(goalkeeperButton())

    await userEvent.keyboard('{ArrowRight}')

    expect(listTabStops()).toEqual([midfielderButton().getAttribute('aria-label')])
  })

  it('says which player has taken focus', async () => {
    const { onVisit } = renderPitch()
    focus(goalkeeperButton())

    await userEvent.keyboard('{ArrowRight}')

    expect(onVisit).toHaveBeenLastCalledWith(midfielderButton())
  })

  it('leaves arrow keys alone while Alt, Ctrl or Cmd is held', () => {
    renderPitch()
    focus(goalkeeperButton())

    const wasNotStopped = fireEvent.keyDown(goalkeeperButton(), { key: 'ArrowLeft', altKey: true })

    expect(wasNotStopped).toBe(true)
    expect(goalkeeperButton()).toHaveFocus()
  })

  it('asks to open the panel on Enter', async () => {
    const { onOpen, onSelect } = renderPitch()
    focus(sakaButton())

    await userEvent.keyboard('{Enter}')

    expect(onOpen).toHaveBeenCalledExactlyOnceWith('saka')
    expect(onSelect).not.toHaveBeenCalled()
  })

  it('does nothing on Space, and stops the page scrolling', () => {
    const { onOpen, onSelect } = renderPitch()
    focus(sakaButton())

    const wasNotStopped = fireEvent.keyDown(sakaButton(), { key: ' ' })

    expect(wasNotStopped).toBe(false)
    expect(onOpen).not.toHaveBeenCalled()
    expect(onSelect).not.toHaveBeenCalled()
  })
})

describe('clicking and tapping', () => {
  it('selects a player and puts focus on them', async () => {
    const { onSelect } = renderPitch()

    await userEvent.click(sakaButton())

    expect(onSelect).toHaveBeenCalledExactlyOnceWith('saka')
    expect(sakaButton()).toHaveFocus()
  })

  it('selects the ball', async () => {
    const { onSelect } = renderPitch()

    await userEvent.click(ballButton())

    expect(onSelect).toHaveBeenCalledExactlyOnceWith('ball')
  })

  it('selects a player by their name', async () => {
    const { container, onSelect } = renderPitch()

    await userEvent.click(findPart(container, '[data-player-name="saka"] text'))

    expect(onSelect).toHaveBeenCalledExactlyOnceWith('saka')
    expect(sakaButton()).toHaveFocus()
  })

  it('selects the selected player again from the copy drawn on top', async () => {
    const { container, onSelect } = renderPitch({ selectedId: 'saka' })

    await userEvent.click(findPart(container, '[data-raised-copy="saka"] circle'))

    expect(onSelect).toHaveBeenCalledExactlyOnceWith('saka')
    expect(sakaButton()).toHaveFocus()
  })

  it('deselects on an empty part of the pitch', async () => {
    const { onSelect } = renderPitch({ selectedId: 'saka' })

    await userEvent.click(screen.getByTestId('grass'))

    expect(onSelect).toHaveBeenCalledExactlyOnceWith(null)
  })

  it('does nothing in the space beside the pitch', async () => {
    const { onSelect } = renderPitch({ selectedId: 'saka' })

    await userEvent.click(screen.getByRole('group', { name: /^Pitch/ }))

    expect(onSelect).not.toHaveBeenCalled()
  })
})

function listRaised(container: Element): string[] {
  return [...container.querySelectorAll('[data-raised-copy][data-raised]')].map((copy) => copy.getAttribute('data-raised-copy') ?? '')
}

describe('the selected player', () => {
  it('is drawn over the others by a copy, with a yellow rim', () => {
    const { container } = renderPitch({ selectedId: 'rice' })

    expect(listRaised(container)).toEqual(['rice'])
    expect(findPart(container, '[data-raised-copy="rice"] [data-rim="selected"]')).toBeInTheDocument()
    expect(container.querySelectorAll('[data-rim="selected"]')).toHaveLength(1)
  })

  it('has its copy over every player and under the ball', () => {
    const { container } = renderPitch({ selectedId: 'raya' })
    const drawn = [...container.querySelectorAll('[data-player], [data-raised-copy], [data-testid="ball"]')]

    const lastPlayer = drawn.findLastIndex((part) => part.hasAttribute('data-player'))
    const firstCopy = drawn.findIndex((part) => part.hasAttribute('data-raised-copy'))

    expect(firstCopy).toBeGreaterThan(lastPlayer)
    expect(drawn.at(-1)).toBe(screen.getByTestId('ball'))
  })

  it('is hidden from screen readers in its copy', () => {
    const { container } = renderPitch({ selectedId: 'rice' })

    expect(findPart(container, '[data-raised-copy="rice"]').closest('[aria-hidden="true"]')).not.toBeNull()
  })

  it('does not move any element, so no transition is cut off', () => {
    const { container, change } = renderPitch()
    const before = [...container.querySelectorAll('[data-player], [data-raised-copy], [data-player-name]')]

    change({ selectedId: 'raya' })
    const after = [...container.querySelectorAll('[data-player], [data-raised-copy], [data-player-name]')]

    expect(after).toHaveLength(before.length)
    after.forEach((part, partIndex) => expect(part).toBe(before[partIndex]))
  })

  it('has the same keyboard ring as any other player, and no second ring', () => {
    const { container, change } = renderPitch()
    const readFocusRadius = () => Number(findPart(container, '[data-player="rice"] [data-ring="focus"] circle').getAttribute('r'))
    const unselected = readFocusRadius()

    change({ selectedId: 'rice' })

    expect(readFocusRadius()).toBe(unselected)
    expect(findPart(container, '[data-raised-copy="rice"]').querySelector('[data-ring]')).toBeNull()
  })

  it('can be the ball, whose own rim turns yellow', () => {
    const { container } = renderPitch({ selectedId: 'ball' })

    expect(findPart(container, '[data-testid="ball"] [data-rim="selected"]')).toBeInTheDocument()
    expect(listRaised(container)).toEqual([])
  })

  it('has a square rim when they are an opponent', () => {
    const { container } = renderPitch({ players: [{ ...saka, team: 'opponent' }], visitingOrder: ['saka'], selectedId: 'saka' })

    expect(findPart(container, '[data-raised-copy="saka"] rect[data-rim="selected"]')).toBeInTheDocument()
  })
})

describe('names', () => {
  it('are drawn again over the keyboard ring of their own player', () => {
    const { container } = renderPitch()
    const name = findPart(container, '[data-player-name="saka"] text')
    const ring = findPart(container, '[data-player="saka"] [data-ring="focus"]')

    expect(name.id).not.toBe('')
    expect(ring.lastElementChild?.tagName).toBe('use')
    expect(ring.lastElementChild).toHaveAttribute('href', `#${name.id}`)
  })

  it('are not drawn again for a player with no name', () => {
    const { container } = renderPitch()

    expect(findPart(container, '[data-player="rice"] [data-ring="focus"]').querySelector('use')).toBeNull()
  })

  it('are drawn under every player', () => {
    const { container } = renderPitch()
    const drawn = [...container.querySelectorAll('[data-player], [data-player-name]')]

    const lastName = drawn.findLastIndex((part) => part.hasAttribute('data-player-name'))
    const firstPlayer = drawn.findIndex((part) => part.hasAttribute('data-player'))

    expect(lastName).toBeLessThan(firstPlayer)
  })
})

describe('a player who is going off', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  const withoutSaka = { players: [raya, rice], visitingOrder: ['raya', 'rice'] }

  it('is not a button or a Tab stop, and cannot be clicked', () => {
    const { container, change } = renderPitch()

    change(withoutSaka)

    const leaving = findPart(container, '[data-player="saka"]')
    expect(leaving).not.toHaveAttribute('role')
    expect(leaving).toHaveAttribute('tabindex', '-1')
    expect(leaving).not.toHaveAttribute('data-selects')
    expect(findPart(container, '[data-player-name="saka"]')).not.toHaveAttribute('data-selects')
    expect(screen.getAllByRole('button')).toHaveLength(3)
  })

  it('passes focus to the first player', () => {
    const { change } = renderPitch()
    focus(sakaButton())

    change(withoutSaka)

    expect(goalkeeperButton()).toHaveFocus()
    expect(listTabStops()).toEqual([goalkeeperButton().getAttribute('aria-label')])
  })

  it('passes focus to the ball when no player is left', () => {
    const { change } = renderPitch()
    focus(sakaButton())

    change({ players: [], visitingOrder: [] })

    expect(ballButton()).toHaveFocus()
  })

  it('leaves focus alone when it was on someone else', () => {
    const { change } = renderPitch()
    focus(midfielderButton())

    change(withoutSaka)

    expect(midfielderButton()).toHaveFocus()
  })
})

describe('focus asked for from outside the pitch', () => {
  it('can go to a player', () => {
    const { ref } = renderPitch()

    act(() => ref.current?.focusPlayer('saka'))

    expect(sakaButton()).toHaveFocus()
  })

  it('can go to the Tab stop', () => {
    const { ref } = renderPitch()

    act(() => ref.current?.focusTabStop())

    expect(goalkeeperButton()).toHaveFocus()
  })
})

describe('finding a player from outside the pitch', () => {
  it('gives the button of the player asked for', () => {
    const { ref } = renderPitch()

    expect(ref.current?.findPlayer('saka')).toBe(sakaButton())
  })
})
