import { createContext, type RefObject, useContext } from 'react'

type ControlsScreenContextValue = {
  isOpen: boolean
  settingsButtonRef: RefObject<HTMLButtonElement | null>
  open: () => void
  close: () => void
  closeThenFocusSettingsButton: () => void
}

export const ControlsScreenContext = createContext<ControlsScreenContextValue | null>(null)

export function useControlsScreen(): ControlsScreenContextValue {
  const value = useContext(ControlsScreenContext)
  if (!value) {
    throw new Error('useControlsScreen needs a ControlsScreenProvider')
  }

  return value
}
