import type { ReactNode } from 'react'
import { CrashBoundary } from './CrashBoundary'
import type { Page } from './pageTitle'
import { usePageTitle } from './usePageTitle'

export function ModeScreen({ page, children }: { page: Page; children: ReactNode }) {
  usePageTitle(page)

  return <CrashBoundary>{children}</CrashBoundary>
}
