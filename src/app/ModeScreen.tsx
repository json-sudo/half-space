import type { ReactNode } from 'react'
import type { FailedChange } from '../plan/makeGuardedChange'
import { CrashBoundary } from './CrashBoundary'
import type { ModePage } from './pages'
import { usePageTitle } from './usePageTitle'

type Props = {
  page: ModePage
  failedChange: FailedChange | null
  dismissFailedChange: () => void
  startOver: () => void
  onCrashChange: (hasCrashed: boolean) => void
  children: ReactNode
}

export function ModeScreen({ page, failedChange, dismissFailedChange, startOver, onCrashChange, children }: Props) {
  usePageTitle(page.name)

  return (
    <CrashBoundary
      warning={failedChange ? null : `Trying again starts ${page.name} afresh.`}
      onTryAgain={failedChange ? dismissFailedChange : startOver}
      onCrashChange={onCrashChange}
    >
      {children}
    </CrashBoundary>
  )
}
