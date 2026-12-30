import type { ReactNode } from 'react'
import { CrashBoundary } from './CrashBoundary'
import type { ModePage } from './pages'
import { usePageTitle } from './usePageTitle'

export function ModeScreen({ page, children }: { page: ModePage; children: ReactNode }) {
  usePageTitle(page.name)

  return <CrashBoundary>{children}</CrashBoundary>
}
