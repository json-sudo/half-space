import { describe, expect, it } from 'vitest'
import { isComposingKey } from './isComposingKey'

describe('a key pressed in a text box', () => {
  it.each([
    { kind: 'while an input method is composing', press: { key: 'Enter', isComposing: true } },
    { kind: 'that Safari reports as ending composing', press: { key: 'Enter', keyCode: 229 } },
  ])('belongs to the input method when it is pressed $kind', ({ press }) => {
    expect(isComposingKey(new KeyboardEvent('keydown', press))).toBe(true)
  })

  it('does not, when nothing is being composed', () => {
    expect(isComposingKey(new KeyboardEvent('keydown', { key: 'Enter', keyCode: 13 }))).toBe(false)
  })
})
