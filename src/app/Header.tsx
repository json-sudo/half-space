import { Link, useRoute } from 'wouter'
import { fmModeAddress, normalModeAddress } from './addresses'
import styles from './Header.module.scss'

function ModeLink({ address, name }: { address: typeof normalModeAddress; name: string }) {
  const [isCurrent] = useRoute(address.pattern)

  return (
    <Link href={address.href} className={styles['link']} aria-current={isCurrent ? 'page' : undefined}>
      {name}
    </Link>
  )
}

export function Header() {
  return (
    <header className={styles['header']}>
      <span className={styles['brand']}>half-space</span>
      <nav className={styles['modes']} aria-label="Modes">
        <ModeLink address={normalModeAddress} name="Normal mode" />
        <ModeLink address={fmModeAddress} name="FM mode" />
      </nav>
    </header>
  )
}
