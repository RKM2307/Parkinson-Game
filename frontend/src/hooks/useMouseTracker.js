import { useEffect } from 'react'
import useGameStore from '../store/gameStore'

export function useMouseTracker(containerRef) {
  useEffect(() => {
    const el = containerRef?.current
    if (!el) return

    const handle = (e) => {
      const state = useGameStore.getState()
      if (state.screen !== 'game' || state.paused) return
      const rect = el.getBoundingClientRect()
      useGameStore.getState().addMousePoint(
        e.clientX - rect.left,
        e.clientY - rect.top
      )
    }

    el.addEventListener('pointermove', handle, { passive: true })
    return () => el.removeEventListener('pointermove', handle)
  }, [containerRef])
}
