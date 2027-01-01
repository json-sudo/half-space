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
      <h1>Normal mode</h1>
      <Pitch players={listPitchPlayers(plan)} ball={plan.ball} />
    </>
  )
}
