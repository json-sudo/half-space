import { Link, useRoute } from 'wouter'
import styles from './Header.module.scss'
import { fmModePage, type ModePage, normalModePage } from './pages'

function ModeLink({ page }: { page: ModePage }) {
  const [isCurrent] = useRoute(page.pattern)

  return (
    <Link href={page.href} className={styles['link']} aria-current={isCurrent ? 'page' : undefined}>
      {page.name}
    </Link>
  )
}

export function Header() {
  return (
    <header className={styles['header']}>
      <span className={styles['brand']}>half-space</span>
      <nav className={styles['modes']} aria-label="Modes">
        <ModeLink page={normalModePage} />
        <ModeLink page={fmModePage} />
      </nav>
    </header>
  )
}
