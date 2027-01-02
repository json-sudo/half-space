import { type RefObject, useLayoutEffect, useState } from 'react'
import { keepIfUnchanged } from '../plan/keepIfUnchanged'

export function useNameWidths(namesRef: RefObject<SVGElement | null>): Readonly<Record<string, number>> {
  const [widths, setWidths] = useState<Readonly<Record<string, number>>>({})

  useLayoutEffect(() => {
    const measure = () => {
      const texts = namesRef.current?.querySelectorAll<SVGTextElement>('[data-name-text]') ?? []
      const measured = Object.fromEntries(Array.from(texts, (text) => [text.getAttribute('data-name-text'), text.getComputedTextLength()]))

      setWidths((current) => keepIfUnchanged(current, measured))
    }

    measure()
    void document.fonts.ready.then(measure)
  })

  return widths
}
