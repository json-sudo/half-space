import type { ReactNode, Ref } from 'react'
import { Button } from 'react-aria-components'
import styles from './HeaderButton.module.scss'

type Props = {
  name: string
  icon: ReactNode
  isDisabled?: boolean
  onPress?: () => void
  ref?: Ref<HTMLButtonElement>
}

export function HeaderButton({ name, icon, isDisabled = false, onPress, ref }: Props) {
  return (
    <Button
      {...(ref && { ref })}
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
