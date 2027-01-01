import { VisuallyHidden } from 'react-aria-components'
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

  const formationPicker = (
    <FormationPicker
      mode="fm"
      heading="My team"
      chosenFormationId={plan.myTeam.formationId}
      onChoose={(formationId) => makeChange({ type: 'chooseFormation', teamId: 'myTeam', formationId })}
    />
  )

  return (
    <>
      <VisuallyHidden>
        <h1>FM mode</h1>
      </VisuallyHidden>
      <ModeLayout left={formationPicker} right={null}>
        <Pitch players={listPitchPlayers(plan)} ball={null} />
      </ModeLayout>
    </>
  )
}
