import { useFmModePlan } from '../../fm-mode/useFmModePlan'
import { wouldResetDoAnything } from '../../plan/fmMode/wouldResetDoAnything'
import { ButtonsOrMenu } from './ButtonsOrMenu'
import { ResetIcon } from './icons'

export function FmModeActions({ hasModeCrashed }: { hasModeCrashed: boolean }) {
  const { plan, makeChange } = useFmModePlan()
  const reset = {
    name: 'Reset',
    icon: <ResetIcon />,
    isDisabled: hasModeCrashed || !wouldResetDoAnything(plan),
    run: () => makeChange({ type: 'reset' }),
  }

  return <ButtonsOrMenu actions={[reset]} hasModeCrashed={hasModeCrashed} />
}
