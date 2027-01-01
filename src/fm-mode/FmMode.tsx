import { Pitch } from '../pitch/Pitch'
import { listPitchPlayers } from './listPitchPlayers'
import { useFmModePlan } from './useFmModePlan'

export function FmMode() {
  const { plan, failedChange } = useFmModePlan()
  if (failedChange) {
    throw failedChange.error
  }

  return (
    <>
      <h1>FM mode</h1>
      <Pitch players={listPitchPlayers(plan)} ball={null} />
    </>
  )
}
