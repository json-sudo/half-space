import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { keepAbovePanel, readVisibleBottom } from './keepAbovePanel'

function placedAt(bottom: number, { position = 'static', height = 48 } = {}): HTMLElement {
  const element = document.createElement('div')
  element.style.position = position
  vi.spyOn(element, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, bottom - height, 0, height))
  document.body.append(element)
  return element
}

function stuckPanel(): HTMLElement {
  return placedAt(499, { position: 'sticky', height: 64 })
}

describe('keeping a player above the stuck panel', () => {
  const scrollBy = vi.fn()

  beforeEach(() => {
    vi.stubGlobal('scrollBy', scrollBy)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    scrollBy.mockClear()
    document.body.replaceChildren()
  })

  it('scrolls the page by what the panel covers, and room for the ring', () => {
    keepAbovePanel(placedAt(480), stuckPanel())

    expect(scrollBy).toHaveBeenCalledExactlyOnceWith(0, 57)
  })

  it('scrolls for a player of whom only the ring would be covered', () => {
    keepAbovePanel(placedAt(430), stuckPanel())

    expect(scrollBy).toHaveBeenCalledExactlyOnceWith(0, 7)
  })

  it('does not scroll for a player who is clear of it', () => {
    keepAbovePanel(placedAt(400), stuckPanel())

    expect(scrollBy).not.toHaveBeenCalled()
  })

  it('does not scroll for a panel that is not stuck to the window', () => {
    keepAbovePanel(placedAt(480), placedAt(435))

    expect(scrollBy).not.toHaveBeenCalled()
  })

  it('does nothing with no player', () => {
    keepAbovePanel(null, stuckPanel())

    expect(scrollBy).not.toHaveBeenCalled()
  })

  it('does nothing with no panel', () => {
    keepAbovePanel(placedAt(480), null)

    expect(scrollBy).not.toHaveBeenCalled()
  })
})

describe('where the part of the window in view ends', () => {
  afterEach(() => {
    document.body.replaceChildren()
  })

  it('is the top of the panel stuck to the bottom', () => {
    expect(readVisibleBottom(stuckPanel())).toBe(435)
  })

  it.each([
    { with: 'no panel', panel: () => null },
    { with: 'a panel that is not stuck', panel: () => placedAt(480) },
  ])('is the bottom of the window with $with', ({ panel }) => {
    expect(readVisibleBottom(panel())).toBe(window.innerHeight)
  })
})
