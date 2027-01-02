import type { ReactNode } from 'react'
import { useIsDesktopWidth } from '../styles/breakpoint'
import styles from './ModeLayout.module.scss'

type Props = {
  left: ReactNode
  right: ReactNode
  panel: ReactNode
  panelSide: 'left' | 'right'
  children: ReactNode
}

export function ModeLayout({ left, right, panel, panelSide, children }: Props) {
  const isDesktop = useIsDesktopWidth()

  return (
    <div className={styles['layout']}>
      {isDesktop && (
        <div className={styles['column']}>
          {panelSide === 'left' && panel}
          {left}
        </div>
      )}
      <div className={styles['centre']}>
        {children}
        {!isDesktop && panel}
      </div>
      {isDesktop && (
        <div className={styles['column']}>
          {panelSide === 'right' && panel}
          {right}
        </div>
      )}
    </div>
  )
}
