import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { FormationPicker } from './FormationPicker'
import { getFormationsForMode, type Mode } from './formationsForMode'

type Options = { mode?: Mode; chosenFormationId?: string | null }

function openPicker({ mode = 'normal', chosenFormationId = null }: Options = {}) {
  const onChoose = vi.fn<(formationId: string) => void>()
  render(
    <>
      <FormationPicker mode={mode} heading="My team" chosenFormationId={chosenFormationId} onChoose={onChoose} />
      <button type="button">Somewhere else</button>
      <p>Plain text elsewhere</p>
    </>,
  )

  return { onChoose, user: userEvent.setup() }
}

function picker() {
  return screen.getByRole('group', { name: 'My team' })
}

function listButtons(): HTMLElement[] {
  return within(picker()).getAllByRole('button')
}

function button(name: string): HTMLElement {
  return within(picker()).getByRole('button', { name })
}

function searchBox(): HTMLElement {
  return screen.getByRole('combobox', { name: 'Search formations' })
}

function querySearchBox(): HTMLElement | null {
  return screen.queryByRole('combobox')
}

function listOptions(): (string | null)[] {
  return within(screen.getByRole('listbox', { name: 'Other formations' }))
    .queryAllByRole('option')
    .map((option) => option.textContent)
}

function listOption(name: string): HTMLElement {
  return screen.getByRole('option', { name })
}

describe('the formation buttons', () => {
  it('shows the heading, both formations and More, with none pressed until one is chosen', () => {
    openPicker()

    expect(screen.getByRole('heading', { name: 'My team' })).toBeInTheDocument()
    expect(listButtons().map((each) => each.textContent)).toEqual(['4-3-3', '4-2-3-1', 'More'])
    for (const each of listButtons()) {
      expect(each).toHaveAttribute('aria-pressed', 'false')
    }
    expect(button('More')).toHaveAttribute('aria-expanded', 'false')
    expect(querySearchBox()).not.toBeInTheDocument()
  })

  it.each([
    { chosenFormationId: '4-3-3', pressed: ['true', 'false', 'false'] },
    { chosenFormationId: '4-2-3-1', pressed: ['false', 'true', 'false'] },
  ])('marks only $chosenFormationId as pressed when it is chosen', ({ chosenFormationId, pressed }) => {
    openPicker({ chosenFormationId })

    expect(listButtons().map((each) => each.getAttribute('aria-pressed'))).toEqual(pressed)
  })

  it('shows a formation from the list on More, marked as pressed', () => {
    openPicker({ chosenFormationId: '4-4-2' })

    expect(button('4-4-2')).toHaveAttribute('aria-pressed', 'true')
    expect(button('4-3-3')).toHaveAttribute('aria-pressed', 'false')
    expect(within(picker()).queryByRole('button', { name: 'More' })).not.toBeInTheDocument()
  })

  it.each([
    { chosenFormationId: null, moreText: 'More' },
    { chosenFormationId: '4-4-2', moreText: '4-4-2' },
  ])('has a caret on $moreText alone, which screen readers skip', ({ chosenFormationId, moreText }) => {
    openPicker({ chosenFormationId })

    expect(button(moreText).querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
    expect(button('4-3-3').querySelector('svg')).not.toBeInTheDocument()
    expect(button('4-2-3-1').querySelector('svg')).not.toBeInTheDocument()
  })

  it('chooses the formation that is already chosen when it is pressed again', async () => {
    const { user, onChoose } = openPicker({ chosenFormationId: '4-3-3' })

    await user.click(button('4-3-3'))

    expect(onChoose.mock.calls).toEqual([['4-3-3']])
  })
})

describe('the list of other formations', () => {
  it.each(['normal', 'fm'] as const)('has every other formation of %s mode, in order', async (mode) => {
    const { user } = openPicker({ mode })

    await user.click(button('More'))

    const others = getFormationsForMode(mode).filter(({ id }) => id !== '4-3-3' && id !== '4-2-3-1')
    expect(listOptions()).toEqual(others.map(({ name }) => name))
    expect(button('More')).toHaveAttribute('aria-expanded', 'true')
  })

  it('finds 4-4-2 when "442" is typed', async () => {
    const { user } = openPicker()
    await user.click(button('More'))

    await user.type(searchBox(), '442')

    expect(listOptions()).toEqual(['4-4-2', '4-4-2 diamond'])
  })

  it('says when no formation matches', async () => {
    const { user } = openPicker()
    await user.click(button('More'))

    await user.type(searchBox(), '999')

    expect(screen.getByText('No other formations found')).toBeInTheDocument()
  })

  it('leaves out the two formations that have buttons, even when they are searched for', async () => {
    const { user } = openPicker()
    await user.click(button('More'))

    await user.type(searchBox(), '4231')

    expect(screen.getByText('No other formations found')).toBeInTheDocument()
  })

  it('starts with an empty search each time', async () => {
    const { user } = openPicker()
    await user.click(button('More'))
    await user.type(searchBox(), '999')
    await user.click(button('More'))

    await user.click(button('More'))

    expect(searchBox()).toHaveValue('')
    expect(listOptions()).toHaveLength(16)
  })
})

describe('choosing from the list', () => {
  it('gives the formation, closes the list and puts focus back on More', async () => {
    const { user, onChoose } = openPicker()
    await user.click(button('More'))

    await user.click(listOption('4-4-2'))

    expect(onChoose.mock.calls).toEqual([['4-4-2']])
    expect(querySearchBox()).not.toBeInTheDocument()
    expect(button('More')).toHaveFocus()
  })

  it('gives the formation that is already chosen again', async () => {
    const { user, onChoose } = openPicker({ chosenFormationId: '4-4-2' })
    await user.click(button('4-4-2'))

    await user.click(listOption('4-4-2'))

    expect(onChoose.mock.calls).toEqual([['4-4-2']])
  })

  it('takes the first match with Enter', async () => {
    const { user, onChoose } = openPicker()
    await user.click(button('More'))

    await user.type(searchBox(), '442{Enter}')

    expect(onChoose.mock.calls).toEqual([['4-4-2']])
    expect(button('More')).toHaveFocus()
  })

  it('moves through the list with the arrow keys', async () => {
    const { user, onChoose } = openPicker()
    await user.click(button('More'))

    await user.keyboard('{ArrowDown}{ArrowDown}{Enter}')

    expect(onChoose.mock.calls).toEqual([['4-2-2-2']])
  })
})

describe('closing the list without choosing from it', () => {
  it('closes on Escape, even with something typed, and puts focus back on More', async () => {
    const { user, onChoose } = openPicker()
    await user.click(button('More'))
    await user.type(searchBox(), '44')

    await user.keyboard('{Escape}')

    expect(querySearchBox()).not.toBeInTheDocument()
    expect(button('More')).toHaveFocus()
    expect(onChoose).not.toHaveBeenCalled()
  })

  it('closes when More is pressed again', async () => {
    const { user, onChoose } = openPicker()
    await user.click(button('More'))

    await user.click(button('More'))

    expect(querySearchBox()).not.toBeInTheDocument()
    expect(button('More')).toHaveAttribute('aria-expanded', 'false')
    expect(onChoose).not.toHaveBeenCalled()
  })

  it.each(['4-3-3', '4-2-3-1'])('closes when %s is pressed, and chooses it', async (name) => {
    const { user, onChoose } = openPicker()
    await user.click(button('More'))

    await user.click(button(name))

    expect(querySearchBox()).not.toBeInTheDocument()
    expect(onChoose.mock.calls).toEqual([[name]])
  })

  it('closes on a click on another control, leaving focus there', async () => {
    const { user } = openPicker()
    await user.click(button('More'))
    const elsewhere = screen.getByRole('button', { name: 'Somewhere else' })

    await user.click(elsewhere)

    expect(querySearchBox()).not.toBeInTheDocument()
    expect(elsewhere).toHaveFocus()
  })

  it('closes on a click on something that cannot take focus', async () => {
    const { user } = openPicker()
    await user.click(button('More'))

    await user.click(screen.getByText('Plain text elsewhere'))

    expect(querySearchBox()).not.toBeInTheDocument()
  })

  it('closes on tabbing away', async () => {
    const { user } = openPicker()
    await user.click(button('More'))

    await user.tab()

    expect(screen.getByRole('button', { name: 'Somewhere else' })).toHaveFocus()
    expect(querySearchBox()).not.toBeInTheDocument()
  })

  it('stays open when the heading is clicked', async () => {
    const { user } = openPicker()
    await user.click(button('More'))

    await user.click(screen.getByRole('heading', { name: 'My team' }))

    expect(searchBox()).toBeInTheDocument()
  })
})

describe('where focus goes when the list opens', () => {
  it('goes to the search box with a mouse', async () => {
    const { user } = openPicker()

    await user.click(button('More'))

    expect(searchBox()).toHaveFocus()
  })

  it('goes to the search box with the keyboard', async () => {
    const { user } = openPicker()
    button('More').focus()

    await user.keyboard('{Enter}')

    expect(searchBox()).toHaveFocus()
  })

  it('stays off the search box on a touch screen until the box is tapped', async () => {
    const { user } = openPicker()

    await user.pointer({ keys: '[TouchA]', target: button('More') })

    expect(searchBox()).not.toHaveFocus()
    await user.pointer({ keys: '[TouchA]', target: searchBox() })
    expect(searchBox()).toHaveFocus()
  })
})
