import React, { useState, useCallback, useEffect } from 'react'

function MoleBody() {
  return (
    <>
      <div className="mole-head">
        <div className="mole-ear l" />
        <div className="mole-ear r" />
        <div className="mole-brow l" />
        <div className="mole-brow r" />
        <div className="mole-eye l" />
        <div className="mole-eye r" />
        <div className="mole-nose" />
        <div className="mole-mouth" />
      </div>
      <div className="mole-body" />
      <div className="mole-claws">
        <div className="claw-paw" />
        <div className="claw-paw" />
      </div>
    </>
  )
}

// HIT DETECTION:
// We consider a tap a HIT if:
//   1. The tapped holeIndex === activeHole, OR
//   2. The tap is physically within HIT_RADIUS px of the hole centre
//      AND there is an active mole (activeHole !== -1)
// This is handled in GameGrid which passes the right holeIndex.
// Here we just render and fire the callback.

export default function MoleHole({ index, isActive, onTap }) {
  const [hitFlash, setHitFlash] = useState(false)
  const [moleState, setMoleState] = useState('hidden') // 'hidden' | 'up' | 'sinking'

  useEffect(() => {
    if (isActive) {
      setMoleState('up')
    } else {
      setMoleState('sinking')
      const t = setTimeout(() => setMoleState('hidden'), 160)
      return () => clearTimeout(t)
    }
  }, [isActive])

  const handlePointerDown = useCallback((e) => {
    e.preventDefault()
    e.stopPropagation()
    const rect = e.currentTarget.closest('.hole-cell').getBoundingClientRect()
    const hcx = rect.left + rect.width / 2
    const hcy = rect.top  + rect.height / 2
    if (isActive) {
      setHitFlash(true)
      setTimeout(() => setHitFlash(false), 340)
    }
    onTap(index, e.clientX, e.clientY, hcx, hcy)
  }, [index, isActive, onTap])

  const innerClass = moleState === 'up' ? 'up' : moleState === 'sinking' ? 'sinking' : ''

  return (
    <div
      className={`hole-cell${hitFlash ? ' hit-flash' : ''}`}
      onPointerDown={handlePointerDown}
    >
      {/* Dirt mound z=2 */}
      <div className="hole-dirt" />
      {/* Pit darkness z=3 */}
      <div className="hole-pit" />
      {/* Rim highlight z=4 */}
      <div className="hole-rim" />
      {/* Mole clip z=5 — mole rises inside */}
      <div className="mole-clip">
        <div className={`mole-inner${innerClass ? ' ' + innerClass : ''}`}>
          <MoleBody />
        </div>
      </div>
      {/* Hole front cover z=6 — drawn OVER mole bottom so it looks inside hole */}
      <div className="hole-front" />
    </div>
  )
}
