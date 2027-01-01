import { VisuallyHidden } from 'react-aria-components'
import { ModeLayout } from '../layout/ModeLayout'
import { Pitch } from '../pitch/Pitch'
import { listPitchPlayers } from './listPitchPlayers'
import { useNormalModePlan } from './useNormalModePlan'

export function NormalMode() {
  const { history, failedChange } = useNormalModePlan()
  if (failedChange) {
    throw failedChange.error
  }
  const { plan } = history

  return (
    <>
      <VisuallyHidden>
        <h1>Normal mode</h1>
      </VisuallyHidden>
      <ModeLayout left={null} right={null}>
        <Pitch players={listPitchPlayers(plan)} ball={plan.ball} />
      </ModeLayout>
    </>
  )
}
