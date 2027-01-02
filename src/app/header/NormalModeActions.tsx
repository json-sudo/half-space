import { useAnnounce } from '../../announcements/useAnnounce'
import { useControlsScreen } from '../../controls-screen/useControlsScreen'
import { useNormalModeMove } from '../../normal-mode/useNormalModeMove'
import { useNormalModePlan } from '../../normal-mode/useNormalModePlan'
import { wouldDoAnything } from '../../plan/normalMode/wouldDoAnything'
import { ButtonsOrMenu } from './ButtonsOrMenu'
import { HeaderButton } from './HeaderButton'
import { ClearIcon, RedoIcon, ResetIcon, UndoIcon } from '../../icons/icons'
import { useUndoShortcuts } from './useUndoShortcuts'

export function NormalModeActions({ hasModeCrashed }: { hasModeCrashed: boolean }) {
  const { history, makeChange } = useNormalModePlan()
  const { plan, undoSteps, redoSteps } = history
  const { open: openControls } = useControlsScreen()
  const announce = useAnnounce()
  const { move, cancel: cancelMove } = useNormalModeMove()
  const canStep = !hasModeCrashed && !move
  const canUndo = canStep && undoSteps.length > 0
  const canRedo = canStep && redoSteps.length > 0
  const undo = () => {
    if (!canUndo) return
    makeChange({ type: 'undo' })
    announce('Undone')
  }
  const redo = () => {
    if (!canRedo) return
    makeChange({ type: 'redo' })
    announce('Redone')
  }
  useUndoShortcuts({ isOn: !hasModeCrashed, undo, redo })
  const clear = () => {
    cancelMove()
    makeChange({ type: 'clear' })
    openControls()
    announce('Pitch cleared')
  }
  const reset = () => {
    cancelMove()
    makeChange({ type: 'reset' })
    announce('Formation reset')
  }

  const canDo = (type: 'clear' | 'reset') => !hasModeCrashed && wouldDoAnything(plan, { type })
  const clearAndReset = [
    { name: 'Reset', icon: <ResetIcon />, isDisabled: !canDo('reset'), run: reset },
    { name: 'Clear', icon: <ClearIcon />, isDisabled: !canDo('clear'), run: clear },
  ]

  return (
    <>
      <HeaderButton name="Undo" icon={<UndoIcon />} isDisabled={!canUndo} onPress={undo} />
      <HeaderButton name="Redo" icon={<RedoIcon />} isDisabled={!canRedo} onPress={redo} />
      <ButtonsOrMenu actions={clearAndReset} hasModeCrashed={hasModeCrashed} />
    </>
  )
}
