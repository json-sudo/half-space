import { useEffect } from 'react'

const TAKES_TYPING = 'input:not([type="checkbox"], [type="radio"]), textarea, [contenteditable]:not([contenteditable="false"])'
const OPEN_OVERLAY = '[role="dialog"], [role="alertdialog"], [role="menu"]'

function isUndoOrRedoKeys({ key, ctrlKey, metaKey, altKey }: KeyboardEvent): boolean {
  return key.toLowerCase() === 'z' && (ctrlKey || metaKey) && !altKey
}

function isTypingIn(target: EventTarget | null): boolean {
  return target instanceof Element && target.matches(TAKES_TYPING)
}

type Props = {
  isOn: boolean
  undo: () => void
  redo: () => void
}

export function useUndoShortcuts({ isOn, undo, redo }: Props): void {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (!isOn || !isUndoOrRedoKeys(event) || isTypingIn(event.target) || document.querySelector(OPEN_OVERLAY)) return
      event.preventDefault()
      if (event.shiftKey) {
        redo()
      } else {
        undo()
      }
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => document.removeEventListener('keydown', handleKeyDown)
  })
}
