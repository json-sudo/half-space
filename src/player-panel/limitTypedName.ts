import { countCharacters, listCharacters, MOST_NAME_CHARACTERS, takeCharacters } from '../plan/playerName'

type Typing = { previous: string; next: string; caret: number }

type Limited = { value: string; caret: number; isOverLimit: boolean }

function findUnchangedStart(previous: string, typed: string): string {
  const typedCharacters = listCharacters(typed)
  const firstChange = listCharacters(previous).findIndex((character, index) => character !== typedCharacters[index])

  return firstChange === -1 ? previous : typedCharacters.slice(0, firstChange).join('')
}

export function limitTypedName({ previous, next, caret }: Typing): Limited {
  const accepted = { value: next, caret, isOverLimit: false }
  if (countCharacters(next) <= MOST_NAME_CHARACTERS) return accepted

  const typed = next.slice(0, caret)
  const rest = next.slice(caret)
  const unchangedStart = findUnchangedStart(previous.slice(0, previous.length - rest.length), typed)
  const added = typed.slice(unchangedStart.length)
  if (added === '') return accepted

  const room = MOST_NAME_CHARACTERS - countCharacters(unchangedStart + rest)
  const kept = unchangedStart + takeCharacters(added, Math.max(0, room))

  return { value: kept + rest, caret: kept.length, isOverLimit: true }
}
