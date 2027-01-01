import { type ReactNode, useCallback, useState } from 'react'
import { VisuallyHidden } from 'react-aria-components'
import { useControlsScreen } from '../controls-screen/useControlsScreen'
import { useHeldWhileCovered } from '../controls-screen/useHeldWhileCovered'
import { AnnounceContext } from './useAnnounce'

// Enough for everything held behind the controls screen, while stopping the log growing for as long as the page is open
const MOST_ENTRIES_KEPT = 20

// React Aria hides everything behind a dialog or menu from screen readers, except elements marked like this
const KEPT_AUDIBLE_BEHIND_DIALOGS = { 'data-live-announcer': true }

type Announcement = { id: number; message: string }

export function AnnouncementsProvider({ children }: { children: ReactNode }) {
  const [announcements, setAnnouncements] = useState<readonly Announcement[]>([])
  const { isOpen: isPitchCovered } = useControlsScreen()
  const readOut = useHeldWhileCovered(announcements, isPitchCovered)

  const announce = useCallback((message: string) => {
    setAnnouncements((earlier) => [...earlier, { id: (earlier.at(-1)?.id ?? 0) + 1, message }].slice(-MOST_ENTRIES_KEPT))
  }, [])

  return (
    <AnnounceContext value={announce}>
      {children}
      <VisuallyHidden>
        <div role="log" aria-live="polite" aria-relevant="additions" {...KEPT_AUDIBLE_BEHIND_DIALOGS}>
          {readOut.map(({ id, message }) => (
            <p key={id}>{message}</p>
          ))}
        </div>
      </VisuallyHidden>
    </AnnounceContext>
  )
}
