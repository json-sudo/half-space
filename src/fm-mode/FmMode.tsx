import { Pitch } from '../pitch/Pitch'
import { createFmModePlan } from '../plan/fmMode/fmModePlan'
import { listPitchPlayers } from './listPitchPlayers'

const newPlan = createFmModePlan()

export function FmMode() {
  return (
    <>
      <h1>FM mode</h1>
      <Pitch players={listPitchPlayers(newPlan)} ball={null} />
    </>
  )
}
