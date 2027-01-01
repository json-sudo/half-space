import { Link, useRoute } from 'wouter'
import { useIsDesktopWidth } from '../../styles/breakpoint'
import { fmModePage, type ModePage, normalModePage } from '../pages'
import { FmModeActions } from './FmModeActions'
import styles from './Header.module.scss'
import { NormalModeActions } from './NormalModeActions'

function ModeLink({ page }: { page: ModePage }) {
  const [isCurrent] = useRoute(page.pattern)
  const isDesktop = useIsDesktopWidth()

  return (
    <Link href={page.href} className={styles['link']} aria-label={page.name} aria-current={isCurrent ? 'page' : undefined}>
      {isDesktop ? page.name : page.shortName}
    </Link>
  )
}

export function Header({ hasModeCrashed }: { hasModeCrashed: boolean }) {
  const [isNormalMode] = useRoute(normalModePage.pattern)
  const [isFmMode] = useRoute(fmModePage.pattern)

  return (
    <header className={styles['header']}>
      <span className={styles['brand']}>half-space</span>
      <nav className={styles['modes']} aria-label="Modes">
        <ModeLink page={normalModePage} />
        <ModeLink page={fmModePage} />
      </nav>
      <div className={styles['actions']}>
        {isNormalMode && <NormalModeActions hasModeCrashed={hasModeCrashed} />}
        {isFmMode && <FmModeActions hasModeCrashed={hasModeCrashed} />}
      </div>
    </header>
  )
}
