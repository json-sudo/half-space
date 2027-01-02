import { useEffect, useLayoutEffect, useRef } from 'react'

export function useEveryFrame(isOn: boolean, onFrame: () => void): void {
  const latestOnFrame = useRef(onFrame)
  useLayoutEffect(() => {
    latestOnFrame.current = onFrame
  })

  useEffect(() => {
    if (!isOn) return undefined

    let frame = requestAnimationFrame(function run() {
      latestOnFrame.current()
      frame = requestAnimationFrame(run)
    })

    return () => cancelAnimationFrame(frame)
  }, [isOn])
}
