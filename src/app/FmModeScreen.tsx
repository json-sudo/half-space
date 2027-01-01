import { FmMode } from '../fm-mode/FmMode'
import { useFmModePlan } from '../fm-mode/useFmModePlan'
import { ModeScreen } from './ModeScreen'
import { fmModePage } from './pages'

export function FmModeScreen() {
  const { failedChange, dismissFailedChange, startOver } = useFmModePlan()

  return (
    <ModeScreen page={fmModePage} failedChange={failedChange} dismissFailedChange={dismissFailedChange} startOver={startOver}>
      <FmMode />
    </ModeScreen>
  )
}
