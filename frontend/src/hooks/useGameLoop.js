import { useEffect, useRef } from 'react'
import useGameStore from '../store/gameStore'

// Mole visible ms per level
const VISIBLE = [1800, 1200, 750]
// Gap between moles: min + rand*range ms
const GAP_MIN  = [700, 450, 280]
const GAP_RAND = [900, 650, 450]

export function useGameLoop() {
  const running    = useRef(false)
  const moleRef    = useRef(null)
  const hideRef    = useRef(null)
  const tickRef    = useRef(null)
  const { screen } = useGameStore()

  const getState = () => useGameStore.getState()

  function clearTimers() {
    clearTimeout(moleRef.current)
    clearTimeout(hideRef.current)
    clearInterval(tickRef.current)
  }

  function spawnNext() {
    if (!running.current) return
    const s = getState()
    if (s.screen !== 'game' || s.paused) return

    const lvl = Math.min(s.level - 1, 2)
    const gap = GAP_MIN[lvl] + Math.random() * GAP_RAND[lvl]

    moleRef.current = setTimeout(() => {
      if (!running.current) return
      const s2 = getState()
      if (s2.screen !== 'game' || s2.paused) return

      // Random hole ≠ current
      let hole
      do { hole = Math.floor(Math.random() * 12) } while (hole === s2.activeHole)

      s2.showMole(hole)

      const vis = VISIBLE[Math.min(s2.level - 1, 2)]

      hideRef.current = setTimeout(() => {
        if (!running.current) return
        const s3 = getState()
        if (s3.activeHole === hole) {
          // Mole timed out — register as miss
          s3.moleTimedOut()
        }
        spawnNext()
      }, vis)

    }, gap)
  }

  useEffect(() => {
    if (screen !== 'game') {
      running.current = false
      clearTimers()
      return
    }

    running.current = true

    // 1-second countdown ticker
    tickRef.current = setInterval(() => {
      const s = getState()
      if (s.screen === 'game' && !s.paused) s.tickTimer()
    }, 1000)

    // Kick off first mole spawn
    spawnNext()

    return () => {
      running.current = false
      clearTimers()
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen])

  // Handle pause / resume
  useEffect(() => {
    const unsub = useGameStore.subscribe((state, prev) => {
      if (state.screen !== 'game') return
      if (state.paused && !prev.paused) {
        // Just paused — stop timers
        clearTimeout(moleRef.current)
        clearTimeout(hideRef.current)
        // Hide current mole immediately
        if (state.activeHole !== -1) {
          useGameStore.setState({ activeHole: -1 })
        }
      } else if (!state.paused && prev.paused) {
        // Just resumed — start spawning again
        spawnNext()
      }
    })
    return unsub
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
}
