import { describe, expect, it } from 'vitest'
import { limitTypedName } from './limitTypedName'

const family = '\u{1F468}\u200D\u{1F469}\u200D\u{1F467}'
const full = 'Bruno Guimaraes'
const tooLong = 'Alexander Oxlade-Chamberlain'

function typeAtEnd(previous: string, added: string) {
  return limitTypedName({ previous, next: `${previous}${added}`, caret: previous.length + added.length })
}

describe('typing into the name field', () => {
  it('keeps what is typed up to 15 characters', () => {
    expect(typeAtEnd('Bruno Guimarae', 's')).toEqual({ value: full, caret: 15, isOverLimit: false })
  })

  it('leaves out a 16th character', () => {
    expect(typeAtEnd(full, 'x')).toEqual({ value: full, caret: 15, isOverLimit: true })
  })

  it('leaves out a character typed in the middle, not the one at the end', () => {
    const next = 'Bruno xGuimaraes'

    expect(limitTypedName({ previous: full, next, caret: 7 })).toEqual({ value: full, caret: 6, isOverLimit: true })
  })

  it('leaves out a character that matches the ones around it', () => {
    const previous = 'a'.repeat(15)

    expect(limitTypedName({ previous, next: `${previous}a`, caret: 3 })).toEqual({ value: previous, caret: 2, isOverLimit: true })
  })

  it('keeps as much of a paste as fits, where it was pasted', () => {
    const next = 'Bruno Gabriel Jesus Silva'

    expect(limitTypedName({ previous: 'Bruno Silva', next, caret: 20 })).toEqual({ value: 'Bruno GabrSilva', caret: 10, isOverLimit: true })
  })

  it('keeps the start of a paste over the whole name', () => {
    expect(limitTypedName({ previous: full, next: tooLong, caret: tooLong.length })).toEqual({
      value: 'Alexander Oxlad',
      caret: 15,
      isOverLimit: true,
    })
  })

  it('counts an emoji made of several parts as one character', () => {
    const start = 'a'.repeat(14)

    expect(typeAtEnd(start, family)).toEqual({ value: `${start}${family}`, caret: start.length + family.length, isOverLimit: false })
    expect(typeAtEnd(`${start}${family}`, 'b').isOverLimit).toBe(true)
  })

  it('never keeps part of an emoji', () => {
    const start = 'a'.repeat(14)

    expect(typeAtEnd(start, `b${family}`).value).toBe(`${start}b`)
  })

  it('lets an accent be added to the 15th letter', () => {
    const previous = `${'a'.repeat(14)}e`

    expect(typeAtEnd(previous, '\u0301').isOverLimit).toBe(false)
  })
})

describe('a name that arrived longer than 15 characters', () => {
  it('can have characters deleted from it', () => {
    const next = tooLong.slice(0, -1)

    expect(limitTypedName({ previous: tooLong, next, caret: next.length })).toEqual({ value: next, caret: next.length, isOverLimit: false })
  })

  it('takes no more characters', () => {
    expect(typeAtEnd(tooLong, 's')).toEqual({ value: tooLong, caret: tooLong.length, isOverLimit: true })
  })

  it('loses a selected character that is typed over, without gaining the new one', () => {
    const next = `x${tooLong.slice(1)}`

    expect(limitTypedName({ previous: tooLong, next, caret: 1 })).toEqual({ value: tooLong.slice(1), caret: 0, isOverLimit: true })
  })
})
