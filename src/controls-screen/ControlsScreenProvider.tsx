import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { followDesktopWidth, isDesktopWidth } from '../styles/breakpoint'
import { ControlsScreenContext } from './useControlsScreen'

export function ControlsScreenProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false)
  const settingsButtonRef = useRef<HTMLButtonElement>(null)

  const open = useCallback(() => {
    if (!isDesktopWidth()) setIsOpen(true)
  }, [])
  const close = useCallback(() => setIsOpen(false), [])

  function closeThenFocusSettingsButton() {
    if (!isOpen) return
    flushSync(close)
    settingsButtonRef.current?.focus()
  }

  useEffect(() => {
    if (!isOpen) return undefined

    return followDesktopWidth(() => {
      if (!isDesktopWidth()) return
      flushSync(close)
      document.querySelector('main')?.focus()
    })
  }, [isOpen, close])

  return <ControlsScreenContext value={{ isOpen, settingsButtonRef, open, close, closeThenFocusSettingsButton }}>{children}</ControlsScreenContext>
}
