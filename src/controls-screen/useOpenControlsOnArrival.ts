import { useLayoutEffect, useState } from 'react'
import { useControlsScreen } from './useControlsScreen'

export function useOpenControlsOnArrival(isNeeded: boolean): void {
  const { open } = useControlsScreen()
  const [wasNeededOnArrival] = useState(isNeeded)

  useLayoutEffect(() => {
    if (wasNeededOnArrival) open()
  }, [wasNeededOnArrival, open])
}
