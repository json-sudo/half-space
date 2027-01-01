import { useState } from 'react'

export function useHeldWhileCovered<Value>(value: Value, isCovered: boolean): Value {
  const [lastSeen, setLastSeen] = useState(value)
  if (!isCovered && lastSeen !== value) {
    setLastSeen(value)
  }

  return isCovered ? lastSeen : value
}
