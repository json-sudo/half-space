import { VisuallyHidden } from 'react-aria-components'
import { FormationPicker } from '../formations/FormationPicker'
import { ModeLayout } from '../layout/ModeLayout'
import { Pitch } from '../pitch/Pitch'
import { listPitchPlayers } from './listPitchPlayers'
import { useNormalModePlan } from './useNormalModePlan'

export function NormalMode() {
  const { history, failedChange, makeChange } = useNormalModePlan()
  if (failedChange) {
    throw failedChange.error
  }
  const { plan } = history

  const formationPicker = (
    <FormationPicker
      mode="normal"
      heading="My team"
      chosenFormationId={plan.myTeam.formationId}
      onChoose={(formationId) => makeChange({ type: 'chooseFormation', teamId: 'myTeam', formationId })}
    />
  )

  return (
    <>
      <VisuallyHidden>
        <h1>Normal mode</h1>
      </VisuallyHidden>
      <ModeLayout left={null} right={formationPicker}>
        <Pitch players={listPitchPlayers(plan)} ball={plan.ball} />
      </ModeLayout>
    </>
  )
}
