import { useLayoutEffect, useRef, useState } from 'react'

export function useTextWidth() {
  const textRef = useRef<SVGTextElement>(null)
  const [width, setWidth] = useState(0)

  useLayoutEffect(() => {
    const measure = () => {
      const lines = textRef.current?.querySelectorAll('tspan') ?? []

      setWidth(Math.max(0, ...Array.from(lines, (line) => line.getComputedTextLength())))
    }

    measure()
    void document.fonts.ready.then(measure)
  })

  return { textRef, width }
}
