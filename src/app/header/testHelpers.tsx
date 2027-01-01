import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, vi } from 'vitest'
import { Router } from 'wouter'
import { memoryLocation } from 'wouter/memory-location'
import { AnnouncementsProvider } from '../../announcements/AnnouncementsProvider'
import { ControlsScreenProvider } from '../../controls-screen/ControlsScreenProvider'
import { FmModePlanProvider } from '../../fm-mode/FmModePlanProvider'
import { useFmModePlan } from '../../fm-mode/useFmModePlan'
import { NormalModePlanProvider } from '../../normal-mode/NormalModePlanProvider'
import { useNormalModePlan } from '../../normal-mode/useNormalModePlan'
import { Header } from './Header'

const MOVED_PLAYER_ID = 'my-team-starter-1'

function PlanHarness() {
  const { history, makeChange } = useNormalModePlan()
  const fmMode = useFmModePlan()
  const movedPlayer = history.plan.myTeam.starters.find(({ id }) => id === MOVED_PLAYER_ID)
  const fmGoalkeeper = fmMode.plan.myTeam.players.find(({ id }) => id === 'my-team-goalkeeper')

  return (
    <>
      <p data-testid="formation">{history.plan.myTeam.formationId ?? 'none'}</p>
      <p data-testid="moved-player">{JSON.stringify(movedPlayer?.coordinates)}</p>
      <p data-testid="fm-goalkeeper">{fmGoalkeeper?.name ?? 'unnamed'}</p>
      <button type="button" onClick={() => makeChange({ type: 'chooseFormation', teamId: 'myTeam', formationId: '4-4-2' })}>
        Choose 4-4-2
      </button>
      <button type="button" onClick={() => makeChange({ type: 'movePlayer', playerId: MOVED_PLAYER_ID, coordinates: { x: 10, y: 10 } })}>
        Move a player
      </button>
      <button type="button" onClick={() => fmMode.makeChange({ type: 'namePlayer', playerId: 'my-team-goalkeeper', typedName: 'Raya' })}>
        Name the goalkeeper
      </button>
    </>
  )
}

export function openHeaderAt(path: string, { windowWidth = 1440, hasModeCrashed = false } = {}): void {
  vi.stubGlobal('innerWidth', windowWidth)
  render(
    <Router hook={memoryLocation({ path }).hook}>
      <NormalModePlanProvider isNormalModeOpen>
        <FmModePlanProvider>
          <ControlsScreenProvider>
            <AnnouncementsProvider>
              <Header hasModeCrashed={hasModeCrashed} />
              <PlanHarness />
            </AnnouncementsProvider>
          </ControlsScreenProvider>
        </FmModePlanProvider>
      </NormalModePlanProvider>
    </Router>,
  )
}

export function press(buttonName: string): Promise<void> {
  return userEvent.click(screen.getByRole('button', { name: buttonName }))
}

export function headerButton(name: string): HTMLElement {
  return within(screen.getByRole('banner')).getByRole('button', { name })
}

export function expectDisabledButFocusable(element: HTMLElement): void {
  expect(element).toHaveAttribute('aria-disabled', 'true')
  expect(element).toBeEnabled()
}

export function listHeaderButtons(): (string | null)[] {
  return within(screen.getByRole('banner'))
    .queryAllByRole('button')
    .map((button) => button.getAttribute('aria-label'))
}

export function textOf(testId: 'formation' | 'moved-player' | 'fm-goalkeeper'): string | null {
  return screen.getByTestId(testId).textContent
}
