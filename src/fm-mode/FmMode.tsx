import { VisuallyHidden } from 'react-aria-components'
import { ModeLayout } from '../layout/ModeLayout'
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
      <VisuallyHidden>
        <h1>FM mode</h1>
      </VisuallyHidden>
      <ModeLayout left={null} right={null}>
        <Pitch players={listPitchPlayers(plan)} ball={null} />
      </ModeLayout>
    </>
  )
}
