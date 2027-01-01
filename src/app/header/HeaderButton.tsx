import type { ReactNode } from 'react'
import { Button } from 'react-aria-components'
import styles from './HeaderButton.module.scss'

type Props = {
  name: string
  icon: ReactNode
  isDisabled?: boolean
  onPress?: () => void
}

export function HeaderButton({ name, icon, isDisabled = false, onPress }: Props) {
  return (
    <Button
      className={styles['button'] ?? ''}
      aria-label={name}
      onPress={() => {
        if (!isDisabled) onPress?.()
      }}
      render={(props) => <button {...props} title={name} aria-disabled={isDisabled || undefined} />}
    >
      {icon}
    </Button>
  )
}
