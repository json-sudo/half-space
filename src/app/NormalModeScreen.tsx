import { NormalMode } from '../normal-mode/NormalMode'
import { useNormalModePlan } from '../normal-mode/useNormalModePlan'
import { ModeScreen } from './ModeScreen'
import { normalModePage } from './pages'

export function NormalModeScreen({ onCrashChange }: { onCrashChange: (hasCrashed: boolean) => void }) {
  const { failedChange, dismissFailedChange, startOver } = useNormalModePlan()

  return (
    <ModeScreen
      page={normalModePage}
      failedChange={failedChange}
      dismissFailedChange={dismissFailedChange}
      startOver={startOver}
      onCrashChange={onCrashChange}
    >
      <NormalMode />
    </ModeScreen>
  )
}
