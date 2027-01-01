import { VisuallyHidden } from 'react-aria-components'
import { ControlsScreen } from '../controls-screen/ControlsScreen'
import { useControlsScreen } from '../controls-screen/useControlsScreen'
import { useHeldWhileCovered } from '../controls-screen/useHeldWhileCovered'
import { useOpenControlsOnArrival } from '../controls-screen/useOpenControlsOnArrival'
import { FormationPicker } from '../formations/FormationPicker'
import { ModeLayout } from '../layout/ModeLayout'
import { Pitch } from '../pitch/Pitch'
import { isEmptyPlan } from '../plan/normalMode/normalModePlanQueries'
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
  useOpenControlsOnArrival(isEmptyPlan(plan))

  const formationPicker = (
    <FormationPicker
      mode="normal"
      heading="My team"
      chosenFormationId={plan.myTeam.formationId}
      onChoose={(formationId) => {
        makeChange({ type: 'chooseFormation', teamId: 'myTeam', formationId })
        closeThenFocusSettingsButton()
      }}
    />
  )

  return (
    <>
      <VisuallyHidden>
        <h1>Normal mode</h1>
      </VisuallyHidden>
      <ModeLayout left={null} right={formationPicker}>
        <Pitch players={listPitchPlayers(shownPlan)} ball={shownPlan.ball} />
      </ModeLayout>
      <ControlsScreen>{formationPicker}</ControlsScreen>
    </>
  )
}
