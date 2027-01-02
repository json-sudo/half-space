import { type KeyboardEvent, type RefObject, useEffectEvent, useLayoutEffect } from 'react'
import { Input, Label, Text, TextField } from 'react-aria-components'
import { useAnnounce } from '../announcements/useAnnounce'
import { isComposingKey } from './isComposingKey'
import styles from './NameField.module.scss'
import { useNameDraft } from './useNameDraft'

const TOO_LONG_MESSAGE = 'Use a first or last name only'

type Props = {
  name: string | null
  inputRef: RefObject<HTMLInputElement | null>
  save: (typedName: string) => void
  returnToPlayer: () => void
  onGrow: () => void
}

export function NameField({ name, inputRef, save, returnToPlayer, onGrow }: Props) {
  const draft = useNameDraft({ name, inputRef, save })
  const announce = useAnnounce()

  const sayWhy = useEffectEvent(() => {
    announce(TOO_LONG_MESSAGE)
    onGrow()
  })

  useLayoutEffect(() => {
    if (draft.isTooLong) sayWhy()
  }, [draft.isTooLong])

  function handleKeyDown(event: KeyboardEvent) {
    if (isComposingKey(event.nativeEvent)) return

    if (event.key === 'Enter') {
      event.preventDefault()
      returnToPlayer()
    } else if (event.key === 'Escape' && draft.isChanged) {
      event.preventDefault()
      draft.revert()
    }
  }

  return (
    <TextField className={styles['field'] ?? ''} value={draft.value} onChange={draft.change} onBlur={draft.commit} autoComplete="off">
      <Label>Name</Label>
      <Input
        ref={inputRef}
        autoCapitalize="words"
        enterKeyHint="done"
        spellCheck={false}
        onKeyDown={handleKeyDown}
        onCompositionStart={draft.startComposing}
        onCompositionEnd={draft.finishComposing}
      />
      <Text slot="description">{draft.isTooLong && TOO_LONG_MESSAGE}</Text>
    </TextField>
  )
}
