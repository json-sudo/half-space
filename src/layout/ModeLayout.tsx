import type { ReactNode } from 'react'
import { useIsDesktopWidth } from '../styles/breakpoint'
import styles from './ModeLayout.module.scss'

type Props = {
  left: ReactNode
  right: ReactNode
  children: ReactNode
}

export function ModeLayout({ left, right, children }: Props) {
  const isDesktop = useIsDesktopWidth()

  return (
    <div className={styles['layout']}>
      {isDesktop && <div className={styles['column']}>{left}</div>}
      <div className={styles['centre']}>{children}</div>
      {isDesktop && <div className={styles['column']}>{right}</div>}
    </div>
  )
}
