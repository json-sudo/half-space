export type FailedChange = { error: unknown }

export type Guarded<Value> = { value: Value; failedChange: FailedChange | null }

export function guard<Value>(value: Value): Guarded<Value> {
  return { value, failedChange: null }
}

export function makeGuardedChange<Value, Change>(
  guarded: Guarded<Value>,
  change: Change,
  reducer: (value: Value, change: Change) => Value,
): Guarded<Value> {
  try {
    const value = reducer(guarded.value, change)

    return value === guarded.value ? guarded : { ...guarded, value }
  } catch (error) {
    return { ...guarded, failedChange: { error } }
  }
}
