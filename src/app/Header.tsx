import { Link, useRoute } from 'wouter'
import { fmMode, normalMode } from './addresses'
import styles from './Header.module.scss'

function ModeLink({ address, name }: { address: typeof normalMode; name: string }) {
  const [isCurrent] = useRoute(address.pattern)

  return (
    <Link
      href={address.href}
      className={styles['link']}
      aria-current={isCurrent ? 'page' : undefined}
    >
      {name}
    </Link>
  )
}

export function Header() {
  return (
    <header className={styles['header']}>
      <span className={styles['brand']}>half-space</span>
      <nav className={styles['modes']} aria-label="Modes">
        <ModeLink address={normalMode} name="Normal mode" />
        <ModeLink address={fmMode} name="FM mode" />
      </nav>
    </header>
  )
}
