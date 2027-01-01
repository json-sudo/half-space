import { useControlsScreen } from '../../controls-screen/useControlsScreen'
import { useNormalModePlan } from '../../normal-mode/useNormalModePlan'
import { wouldDoAnything } from '../../plan/normalMode/wouldDoAnything'
import { ButtonsOrMenu } from './ButtonsOrMenu'
import { HeaderButton } from './HeaderButton'
import { ClearIcon, RedoIcon, ResetIcon, UndoIcon } from './icons'
import { useUndoShortcuts } from './useUndoShortcuts'

export function NormalModeActions({ hasModeCrashed }: { hasModeCrashed: boolean }) {
  const { history, makeChange } = useNormalModePlan()
  const { plan, undoSteps, redoSteps } = history
  const { open: openControls } = useControlsScreen()
  const undo = () => makeChange({ type: 'undo' })
  const redo = () => makeChange({ type: 'redo' })
  useUndoShortcuts({ isOn: !hasModeCrashed, undo, redo })
  const clear = () => {
    makeChange({ type: 'clear' })
    openControls()
  }

  const canDo = (type: 'clear' | 'reset') => !hasModeCrashed && wouldDoAnything(plan, { type })
  const clearAndReset = [
    { name: 'Reset', icon: <ResetIcon />, isDisabled: !canDo('reset'), run: () => makeChange({ type: 'reset' }) },
    { name: 'Clear', icon: <ClearIcon />, isDisabled: !canDo('clear'), run: clear },
  ]

  return (
    <>
      <HeaderButton name="Undo" icon={<UndoIcon />} isDisabled={hasModeCrashed || undoSteps.length === 0} onPress={undo} />
      <HeaderButton name="Redo" icon={<RedoIcon />} isDisabled={hasModeCrashed || redoSteps.length === 0} onPress={redo} />
      <ButtonsOrMenu actions={clearAndReset} hasModeCrashed={hasModeCrashed} />
    </>
  )
}
