import { useState } from 'react'
import { useAnnounce } from '../../announcements/useAnnounce'
import { useFmModePlan } from '../../fm-mode/useFmModePlan'
import { wouldResetDoAnything } from '../../plan/fmMode/wouldResetDoAnything'
import { ButtonsOrMenu } from './ButtonsOrMenu'
import { ResetIcon } from '../../icons/icons'
import { ResetFmModeDialog } from './ResetFmModeDialog'

export function FmModeActions({ hasModeCrashed }: { hasModeCrashed: boolean }) {
  const { plan, makeChange } = useFmModePlan()
  const announce = useAnnounce()
  const [isAskingToReset, setIsAskingToReset] = useState(false)
  const reset = {
    name: 'Reset',
    icon: <ResetIcon />,
    isDisabled: hasModeCrashed || !wouldResetDoAnything(plan),
    run: () => setIsAskingToReset(true),
  }

  return (
    <>
      <ButtonsOrMenu actions={[reset]} hasModeCrashed={hasModeCrashed} />
      <ResetFmModeDialog
        isOpen={isAskingToReset}
        close={() => setIsAskingToReset(false)}
        reset={() => {
          makeChange({ type: 'reset' })
          announce('Formation reset')
        }}
      />
    </>
  )
}
