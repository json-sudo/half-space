import { Pitch } from '../pitch/Pitch'
import { createNormalModePlan } from '../plan/normalMode/normalModePlan'
import { listPitchPlayers } from './listPitchPlayers'

const newPlan = createNormalModePlan({ isOpponentOn: false })

export function NormalMode() {
  return (
    <>
      <h1>Normal mode</h1>
      <Pitch players={listPitchPlayers(newPlan)} ball={newPlan.ball} />
    </>
  )
}
