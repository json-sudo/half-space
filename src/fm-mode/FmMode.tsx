import { VisuallyHidden } from 'react-aria-components'
import { ControlsScreen } from '../controls-screen/ControlsScreen'
import { useControlsScreen } from '../controls-screen/useControlsScreen'
import { useHeldWhileCovered } from '../controls-screen/useHeldWhileCovered'
import { FormationPicker } from '../formations/FormationPicker'
import { ModeLayout } from '../layout/ModeLayout'
import { Pitch } from '../pitch/Pitch'
import { listPitchPlayers } from './listPitchPlayers'
import { useFmModePlan } from './useFmModePlan'

export function FmMode() {
  const { plan, failedChange, makeChange } = useFmModePlan()
  if (failedChange) {
    throw failedChange.error
  }
  const { isOpen: isPitchCovered, closeThenFocusSettingsButton } = useControlsScreen()
  const shownPlan = useHeldWhileCovered(plan, isPitchCovered)

  const formationPicker = (
    <FormationPicker
      mode="fm"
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
        <h1>FM mode</h1>
      </VisuallyHidden>
      <ModeLayout left={formationPicker} right={null}>
        <Pitch players={listPitchPlayers(shownPlan)} ball={null} />
      </ModeLayout>
      <ControlsScreen>{formationPicker}</ControlsScreen>
    </>
  )
}
