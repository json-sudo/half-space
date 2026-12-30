import { useEffect } from 'react'

export function usePageTitle(pageName: string): void {
  useEffect(() => {
    document.title = `${pageName} - half-space`
  }, [pageName])
}
