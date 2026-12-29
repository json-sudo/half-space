import { useEffect } from 'react'
import { type Page, pageTitle } from './pageTitle'

export function usePageTitle(page: Page): void {
  useEffect(() => {
    document.title = pageTitle(page)
  }, [page])
}
