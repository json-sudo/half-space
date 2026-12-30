import { Link } from 'wouter'
import { usePageTitle } from './usePageTitle'

export function ErrorPage() {
  usePageTitle('Page not found')

  return (
    <>
      <h1>Page not found</h1>
      <p>There is nothing at this address.</p>
      <Link href="/" onClick={(event) => event.currentTarget.closest('main')?.focus()}>
        Go to Normal mode
      </Link>
    </>
  )
}
