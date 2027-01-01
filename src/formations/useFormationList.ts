import { type FocusEvent, type KeyboardEvent, type RefObject, useEffect, useRef, useState } from 'react'
import type { PressEvent } from 'react-aria-components'
import { flushSync } from 'react-dom'

function useCloseOnClickElsewhere(picker: RefObject<HTMLElement | null>, isOpen: boolean, close: () => void): void {
  useEffect(() => {
    if (!isOpen) return undefined

    function handleClick({ target }: MouseEvent) {
      if (target instanceof Node && !picker.current?.contains(target)) close()
    }

    document.addEventListener('click', handleClick, true)

    return () => document.removeEventListener('click', handleClick, true)
  })
}

export function useFormationList() {
  const [openedBy, setOpenedBy] = useState<PressEvent['pointerType'] | null>(null)
  const pickerRef = useRef<HTMLDivElement>(null)
  const moreButtonRef = useRef<HTMLButtonElement>(null)
  const isOpen = openedBy !== null
  const close = () => setOpenedBy(null)
  useCloseOnClickElsewhere(pickerRef, isOpen, close)

  function toggle({ pointerType }: PressEvent) {
    setOpenedBy(isOpen ? null : pointerType)
  }

  function removeListThenFocusMore() {
    flushSync(close)
    moreButtonRef.current?.focus()
  }

  function closeWhenFocusLeaves({ currentTarget, relatedTarget }: FocusEvent) {
    if (relatedTarget && !currentTarget.contains(relatedTarget)) close()
  }

  function closeOnEscape(event: KeyboardEvent) {
    if (!isOpen || event.key !== 'Escape') return
    event.preventDefault()
    event.stopPropagation()
    removeListThenFocusMore()
  }

  return {
    isOpen,
    isSearchBoxFocused: openedBy === 'mouse' || openedBy === 'keyboard',
    pickerRef,
    moreButtonRef,
    close,
    toggle,
    removeListThenFocusMore,
    closeWhenFocusLeaves,
    closeOnEscape,
  }
}
