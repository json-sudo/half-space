import { type RefObject, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { countCharacters, toPlayerName } from '../plan/playerName'
import { limitTypedName } from './limitTypedName'

type Props = {
  name: string | null
  inputRef: RefObject<HTMLInputElement | null>
  save: (typedName: string) => void
}

function saveIfChanged(value: string, savedName: string, save: (typedName: string) => void): string {
  const typedName = toPlayerName(value) ?? ''
  if (typedName !== savedName) save(typedName)

  return typedName
}

function useSaveOnRemoval(value: string, savedName: string, save: (typedName: string) => void): void {
  const latest = useRef({ value, savedName, save })

  useLayoutEffect(() => {
    latest.current = { value, savedName, save }
  })

  useEffect(
    () => () => {
      const { value: lastValue, savedName: lastSavedName, save: lastSave } = latest.current
      saveIfChanged(lastValue, lastSavedName, lastSave)
    },
    [],
  )
}

export function useNameDraft({ name, inputRef, save }: Props) {
  const savedName = name ?? ''
  const untouched = { savedName, value: savedName, isTooLong: false }
  const [draft, setDraft] = useState(untouched)
  if (draft.savedName !== savedName) {
    setDraft(untouched)
  }
  const valueBeforeComposing = useRef<string | null>(null)
  useSaveOnRemoval(draft.value, savedName, save)

  function cutToFit(previous: string) {
    const input = inputRef.current
    if (!input) return

    const limited = limitTypedName({ previous, next: input.value, caret: input.selectionStart ?? input.value.length })
    if (limited.value !== input.value) {
      input.value = limited.value
      input.setSelectionRange(limited.caret, limited.caret)
    }
    const isShorter = countCharacters(limited.value) < countCharacters(previous)
    setDraft({ savedName, value: limited.value, isTooLong: limited.isOverLimit || (draft.isTooLong && !isShorter) })
  }

  function change(value: string) {
    if (valueBeforeComposing.current === null) {
      cutToFit(draft.value)
    } else {
      setDraft({ ...draft, value })
    }
  }

  function startComposing() {
    valueBeforeComposing.current = draft.value
  }

  function finishComposing() {
    const previous = valueBeforeComposing.current ?? draft.value
    valueBeforeComposing.current = null
    cutToFit(previous)
  }

  function commit() {
    setDraft({ savedName, value: saveIfChanged(draft.value, savedName, save), isTooLong: false })
  }

  return {
    value: draft.value,
    isTooLong: draft.isTooLong,
    isChanged: draft.value !== savedName,
    change,
    startComposing,
    finishComposing,
    commit,
    revert: () => setDraft(untouched),
  }
}
