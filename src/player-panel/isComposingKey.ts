// Safari says the Enter that ends composing is not part of it, and this code is then the only sign
const INPUT_METHOD_KEY_CODE = 229

export function isComposingKey(event: KeyboardEvent): boolean {
  return event.isComposing || event.keyCode === INPUT_METHOD_KEY_CODE
}
