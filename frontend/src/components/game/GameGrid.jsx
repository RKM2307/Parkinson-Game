import React, { useCallback, useRef } from 'react'
import MoleHole from './MoleHole'
import useGameStore from '../../store/gameStore'

// How far (px) from hole centre still counts as a hit on the active mole
const HIT_RADIUS = 52

export default function GameGrid() {
  const { activeHole, tapHole } = useGameStore()
  const cellRefs = useRef([])

  const handleTap = useCallback((holeIndex, clientX, clientY, hcx, hcy) => {
    const state = useGameStore.getState()

    // If there is an active mole, check proximity to that hole
    if (state.activeHole !== -1 && holeIndex !== state.activeHole) {
      // Get centre of the active mole's hole
      const activeRef = cellRefs.current[state.activeHole]
      if (activeRef) {
        const rect = activeRef.getBoundingClientRect()
        const ax = rect.left + rect.width  / 2
        const ay = rect.top  + rect.height / 2
        const dist = Math.sqrt((clientX - ax) ** 2 + (clientY - ay) ** 2)
        if (dist <= HIT_RADIUS) {
          // Close enough to the active mole — treat as hit
          tapHole(state.activeHole, clientX, clientY, ax, ay, true)
          return
        }
      }
    }

    tapHole(holeIndex, clientX, clientY, hcx, hcy, false)
  }, [tapHole])

  return (
    <div
      style={{
        flex: 1,
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gridTemplateRows: 'repeat(4, 1fr)',
        gap: '16px 12px',
        padding: '16px 20px 68px',
        alignItems: 'center',
        justifyItems: 'center',
        position: 'relative',
        zIndex: 8
      }}
    >
      {Array.from({ length: 12 }, (_, i) => (
        <div key={i} ref={el => cellRefs.current[i] = el} style={{ display: 'contents' }}>
          <MoleHole
            index={i}
            isActive={activeHole === i}
            onTap={handleTap}
          />
        </div>
      ))}
    </div>
  )
}
