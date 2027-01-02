import { VisuallyHidden } from 'react-aria-components'
import { useAnnounce } from '../announcements/useAnnounce'
import { ControlsScreen } from '../controls-screen/ControlsScreen'
import { useControlsScreen } from '../controls-screen/useControlsScreen'
import { useHeldWhileCovered } from '../controls-screen/useHeldWhileCovered'
import { useOpenControlsOnArrival } from '../controls-screen/useOpenControlsOnArrival'
import { FormationPicker } from '../formations/FormationPicker'
import { getFormationName } from '../formations/formationsForMode'
import { findZoneInPlan, isEmptyPlan, listVisitingOrder } from '../plan/normalMode/normalModePlanQueries'
import { PitchWithPanel } from '../player-panel/PitchWithPanel'
import { listPitchPlayers } from './listPitchPlayers'
import { useNormalModePlan } from './useNormalModePlan'

export function NormalMode() {
  const { history, failedChange, makeChange } = useNormalModePlan()
  if (failedChange) {
    throw failedChange.error
  }
  const { plan } = history
  const { isOpen: isPitchCovered, closeThenFocusSettingsButton } = useControlsScreen()
  const shownPlan = useHeldWhileCovered(plan, isPitchCovered)
  const announce = useAnnounce()
  useOpenControlsOnArrival(isEmptyPlan(plan))

  const formationPicker = (
    <FormationPicker
      mode="normal"
      heading="My team"
      chosenFormationId={plan.myTeam.formationId}
      onChoose={(formationId) => {
        makeChange({ type: 'chooseFormation', teamId: 'myTeam', formationId })
        closeThenFocusSettingsButton()
        announce(`My team, ${getFormationName('normal', formationId)}`)
      }}
    />
  )

  return (
    <>
      <VisuallyHidden>
        <h1>Normal mode</h1>
      </VisuallyHidden>
      <PitchWithPanel
        left={null}
        right={formationPicker}
        panelSide="left"
        onNamePlayer={(playerId, typedName) => makeChange({ type: 'namePlayer', playerId, typedName })}
        players={listPitchPlayers(shownPlan)}
        ball={{ coordinates: shownPlan.ball, zone: findZoneInPlan(shownPlan, shownPlan.ball) }}
        attackingTeam={shownPlan.attackingTeam}
        visitingOrder={listVisitingOrder(shownPlan)}
      />
      <ControlsScreen>{formationPicker}</ControlsScreen>
    </>
  )
}
