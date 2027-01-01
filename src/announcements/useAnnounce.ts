import { createContext, useContext } from 'react'

export const AnnounceContext = createContext<((message: string) => void) | null>(null)

export function useAnnounce(): (message: string) => void {
  const announce = useContext(AnnounceContext)
  if (!announce) {
    throw new Error('useAnnounce needs an AnnouncementsProvider')
  }

  return announce
}
