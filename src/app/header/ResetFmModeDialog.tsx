import { useId } from 'react'
import { Button, Dialog, Heading, Modal, ModalOverlay } from 'react-aria-components'
import styles from './ResetFmModeDialog.module.scss'

type Props = {
  isOpen: boolean
  close: () => void
  reset: () => void
}

export function ResetFmModeDialog({ isOpen, close, reset }: Props) {
  const warningId = useId()

  function closeThenReset() {
    close()
    reset()
  }

  return (
    <ModalOverlay
      className={styles['backdrop'] ?? ''}
      isOpen={isOpen}
      onOpenChange={(isStillOpen) => {
        if (!isStillOpen) close()
      }}
    >
      <Modal className={styles['modal'] ?? ''}>
        <Dialog className={styles['dialog'] ?? ''} role="alertdialog" aria-describedby={warningId}>
          <Heading slot="title" level={2} className={styles['title'] ?? ''}>
            Reset FM mode?
          </Heading>
          <p id={warningId} className={styles['warning']}>
            This removes all names and puts players and roles back to the start. You can't undo it.
          </p>
          <div className={styles['actions']}>
            <Button autoFocus className={styles['cancel'] ?? ''} onPress={close}>
              Cancel
            </Button>
            <Button className={styles['reset'] ?? ''} onPress={closeThenReset}>
              Reset
            </Button>
          </div>
        </Dialog>
      </Modal>
    </ModalOverlay>
  )
}
