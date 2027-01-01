import { type ReactNode, useLayoutEffect } from 'react'
import { Button, Dialog, Heading, Modal, ModalOverlay } from 'react-aria-components'
import styles from './ControlsScreen.module.scss'
import { useControlsScreen } from './useControlsScreen'

function useCloseBeforeTheNextModeOpens(close: () => void): void {
  useLayoutEffect(() => close, [close])
}

export function ControlsScreen({ children }: { children: ReactNode }) {
  const { isOpen, close, closeThenFocusSettingsButton } = useControlsScreen()
  useCloseBeforeTheNextModeOpens(close)

  return (
    <ModalOverlay
      className={styles['screen'] ?? ''}
      isOpen={isOpen}
      onOpenChange={(isStillOpen) => {
        if (!isStillOpen) closeThenFocusSettingsButton()
      }}
    >
      <Modal className={styles['modal'] ?? ''}>
        <Dialog className={styles['dialog'] ?? ''}>
          <div className={styles['bar']}>
            <Heading slot="title" level={2} className={styles['title'] ?? ''}>
              Controls
            </Heading>
            <Button className={styles['showPitch'] ?? ''} onPress={closeThenFocusSettingsButton}>
              Show pitch
            </Button>
          </div>
          <div className={styles['body']}>{children}</div>
        </Dialog>
      </Modal>
    </ModalOverlay>
  )
}
